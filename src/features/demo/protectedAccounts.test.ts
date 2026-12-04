import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { session, user, verification } from "@/db/schema/auth";
import { PASSWORD_RESET_FORBIDDEN_MESSAGE } from "@/features/admin/messages";
import { createPasswordResetLink } from "@/features/admin/passwordReset";
import { setPersonActive, updatePerson } from "@/features/admin/people";
import type { Authz } from "@/features/authz/authz";

import { createTestAuth, TEST_AUTH_ENV } from "../../../test/auth";
import { createTestDb, resetDb, type TestDb } from "../../../test/db";
import {
  insertSector,
  insertSession,
  insertUser,
} from "../../../test/fixtures";
import { DEMO_EMAIL_DOMAIN, DEMO_VISITOR_EMAIL } from "./constants";
import {
  DEMO_RESET_LINK_DISABLED_MESSAGE,
  isProtectedAccount,
  PROTECTED_CHANGE_MESSAGE,
  PROTECTED_DEACTIVATE_MESSAGE,
} from "./protectedAccounts";

const NOW = new Date("2026-12-03T12:00:00.000Z");

let client: PGlite;
let db: TestDb;
let auth: ReturnType<typeof createTestAuth>;

beforeAll(async () => {
  ({ client, db } = await createTestDb());
  auth = createTestAuth(db);
});

afterAll(async () => {
  await client.close();
});

beforeEach(async () => {
  await resetDb(client);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

function demoOn(): void {
  vi.stubEnv("CLOSERY_DEMO", "1");
}

function adminActor(userId: string): Authz {
  return {
    userId,
    name: "Admin Teste",
    email: "admin@exemplo.test",
    role: "admin",
    sectorId: null,
  };
}

function operatorActor(): Authz {
  return {
    userId: "operador-1",
    name: "Operador Teste",
    email: "operador@exemplo.test",
    role: "operator",
    sectorId: "setor",
  };
}

// Uma conta do mundo inventado (domínio reservado) com uma sessão aberta e um link de redefinição guardado, para
// provar que nada disso é tocado quando a action recusa.
async function protectedAdmin(email = `ana@${DEMO_EMAIL_DOMAIN}`) {
  const created = await insertUser(db, {
    role: "admin",
    sectorId: null,
    email,
  });
  await insertSession(db, { userId: created.id });
  await db.insert(verification).values({
    id: `reset-${created.id}`,
    identifier: "reset-password:hash-do-token",
    value: created.id,
    expiresAt: new Date(NOW.getTime() + 60_000),
  });
  return created;
}

async function rowOf(id: string) {
  const [row] = await db.select().from(user).where(eq(user.id, id));
  if (!row) throw new Error("pessoa não encontrada");
  return row;
}

describe("isProtectedAccount", () => {
  it("na demonstração, o domínio reservado é protegido (sem diferença de caixa nem de espaços)", () => {
    demoOn();

    expect(isProtectedAccount(DEMO_VISITOR_EMAIL)).toBe(true);
    expect(
      isProtectedAccount(`  Ana@${DEMO_EMAIL_DOMAIN.toUpperCase()} `),
    ).toBe(true);
  });

  it("na demonstração, outro e-mail não é protegido (nem o de um domínio parecido)", () => {
    demoOn();

    expect(isProtectedAccount("ana@exemplo.test")).toBe(false);
    expect(isProtectedAccount(`ana@${DEMO_EMAIL_DOMAIN}.com`)).toBe(false);
    expect(isProtectedAccount(`ana@x${DEMO_EMAIL_DOMAIN}`)).toBe(false);
  });

  it("sem a variável, nenhuma conta é protegida, nem a do domínio reservado", () => {
    expect(isProtectedAccount(DEMO_VISITOR_EMAIL)).toBe(false);
    vi.stubEnv("CLOSERY_DEMO", "0");
    expect(isProtectedAccount(DEMO_VISITOR_EMAIL)).toBe(false);
  });
});

describe("desativar (setPersonActive)", () => {
  it("na demonstração recusa o link da conta do mundo inventado ANTES de escrever: a pessoa, a sessão e o link seguem como estavam", async () => {
    demoOn();
    const actor = await insertUser(db, { role: "admin", sectorId: null });
    const target = await protectedAdmin();

    const result = await setPersonActive(
      db,
      { actorId: actor.id, userId: target.id, active: false },
      NOW,
    );

    expect(result).toEqual({
      ok: false,
      code: "FORBIDDEN",
      message: PROTECTED_DEACTIVATE_MESSAGE,
    });
    expect((await rowOf(target.id)).deactivatedAt).toBeNull();
    expect(
      await db.select().from(session).where(eq(session.userId, target.id)),
    ).toHaveLength(1);
    expect(
      await db
        .select()
        .from(verification)
        .where(eq(verification.value, target.id)),
    ).toHaveLength(1);
  });

  it("recusa também o visitante e a desativação da própria conta protegida", async () => {
    demoOn();
    const visitor = await protectedAdmin(DEMO_VISITOR_EMAIL);
    const admin = await insertUser(db, { role: "admin", sectorId: null });

    const byOther = await setPersonActive(
      db,
      { actorId: admin.id, userId: visitor.id, active: false },
      NOW,
    );
    const bySelf = await setPersonActive(
      db,
      { actorId: visitor.id, userId: visitor.id, active: false },
      NOW,
    );

    expect(byOther).toMatchObject({
      ok: false,
      message: PROTECTED_DEACTIVATE_MESSAGE,
    });
    expect(bySelf).toMatchObject({
      ok: false,
      message: PROTECTED_DEACTIVATE_MESSAGE,
    });
    expect((await rowOf(visitor.id)).deactivatedAt).toBeNull();
  });

  it("na demonstração, quem não é do domínio reservado é desativado normalmente", async () => {
    demoOn();
    const actor = await insertUser(db, { role: "admin", sectorId: null });
    const sector = await insertSector(db);
    const target = await insertUser(db, {
      role: "operator",
      sectorId: sector.id,
      email: "colega@exemplo.test",
    });

    const result = await setPersonActive(
      db,
      { actorId: actor.id, userId: target.id, active: false },
      NOW,
    );

    expect(result).toEqual({ ok: true });
    expect((await rowOf(target.id)).deactivatedAt).toEqual(NOW);
  });

  it("reativar uma conta do domínio reservado continua permitido (a regra é só contra desativar)", async () => {
    demoOn();
    const actor = await insertUser(db, { role: "admin", sectorId: null });
    const target = await insertUser(db, {
      role: "admin",
      sectorId: null,
      email: `ana@${DEMO_EMAIL_DOMAIN}`,
      deactivatedAt: NOW,
    });

    const result = await setPersonActive(
      db,
      { actorId: actor.id, userId: target.id, active: true },
      NOW,
    );

    expect(result).toEqual({ ok: true });
    expect((await rowOf(target.id)).deactivatedAt).toBeNull();
  });

  it("sem a variável, o mesmo e-mail do domínio reservado é desativado normalmente (e a sessão e o link caem junto)", async () => {
    const actor = await insertUser(db, { role: "admin", sectorId: null });
    const target = await protectedAdmin();

    const result = await setPersonActive(
      db,
      { actorId: actor.id, userId: target.id, active: false },
      NOW,
    );

    expect(result).toEqual({ ok: true });
    expect((await rowOf(target.id)).deactivatedAt).toEqual(NOW);
    expect(
      await db.select().from(session).where(eq(session.userId, target.id)),
    ).toHaveLength(0);
    expect(
      await db
        .select()
        .from(verification)
        .where(eq(verification.value, target.id)),
    ).toHaveLength(0);
  });

  it("pessoa inexistente segue NOT_FOUND na demonstração (a checagem vem depois de achar a pessoa)", async () => {
    demoOn();
    const actor = await insertUser(db, { role: "admin", sectorId: null });

    const result = await setPersonActive(
      db,
      { actorId: actor.id, userId: "nao-existe", active: false },
      NOW,
    );

    expect(result).toMatchObject({ ok: false, code: "NOT_FOUND" });
  });
});

describe("mudar papel e setor (updatePerson)", () => {
  it("na demonstração recusa o link da conta do mundo inventado ANTES de escrever: papel e setor seguem como estavam", async () => {
    demoOn();
    const actor = await insertUser(db, { role: "admin", sectorId: null });
    const sector = await insertSector(db);
    const target = await protectedAdmin();

    const result = await updatePerson(db, {
      actorId: actor.id,
      userId: target.id,
      role: "operator",
      sectorId: sector.id,
    });

    expect(result).toEqual({
      ok: false,
      code: "FORBIDDEN",
      message: PROTECTED_CHANGE_MESSAGE,
    });
    expect(await rowOf(target.id)).toMatchObject({
      role: "admin",
      sectorId: null,
    });
  });

  it("recusa também o mesmo papel (nem editar o setor de um funcionário inventado)", async () => {
    demoOn();
    const actor = await insertUser(db, { role: "admin", sectorId: null });
    const sector = await insertSector(db);
    const other = await insertSector(db, "Outro setor");
    const target = await insertUser(db, {
      role: "operator",
      sectorId: sector.id,
      email: `bruno@${DEMO_EMAIL_DOMAIN}`,
    });

    const result = await updatePerson(db, {
      actorId: actor.id,
      userId: target.id,
      role: "operator",
      sectorId: other.id,
    });

    expect(result).toMatchObject({
      ok: false,
      message: PROTECTED_CHANGE_MESSAGE,
    });
    expect((await rowOf(target.id)).sectorId).toBe(sector.id);
  });

  it("na demonstração, quem não é do domínio reservado muda normalmente", async () => {
    demoOn();
    const actor = await insertUser(db, { role: "admin", sectorId: null });
    const sector = await insertSector(db);
    const target = await insertUser(db, {
      role: "admin",
      sectorId: null,
      email: "colega@exemplo.test",
    });

    const result = await updatePerson(db, {
      actorId: actor.id,
      userId: target.id,
      role: "operator",
      sectorId: sector.id,
    });

    expect(result).toEqual({ ok: true });
    expect(await rowOf(target.id)).toMatchObject({
      role: "operator",
      sectorId: sector.id,
    });
  });

  it("sem a variável, o e-mail do domínio reservado muda normalmente", async () => {
    const actor = await insertUser(db, { role: "admin", sectorId: null });
    const sector = await insertSector(db);
    const target = await insertUser(db, {
      role: "admin",
      sectorId: null,
      email: `ana@${DEMO_EMAIL_DOMAIN}`,
    });

    const result = await updatePerson(db, {
      actorId: actor.id,
      userId: target.id,
      role: "operator",
      sectorId: sector.id,
    });

    expect(result).toEqual({ ok: true });
    expect(await rowOf(target.id)).toMatchObject({
      role: "operator",
      sectorId: sector.id,
    });
  });
});

describe("link de redefinição de senha (createPasswordResetLink)", () => {
  async function resetFor(actor: Authz, userId: string) {
    return createPasswordResetLink(
      db,
      auth,
      { actor, userId, baseURL: TEST_AUTH_ENV.baseURL },
      NOW,
    );
  }

  it("na demonstração recusa o link da conta do mundo inventado ANTES de escrever: o link que já existia continua, nenhum novo nasce", async () => {
    demoOn();
    const admin = await insertUser(db, { role: "admin", sectorId: null });
    const target = await protectedAdmin();

    const result = await resetFor(adminActor(admin.id), target.id);

    expect(result).toEqual({
      ok: false,
      code: "FORBIDDEN",
      message: DEMO_RESET_LINK_DISABLED_MESSAGE,
    });
    const rows = await db
      .select()
      .from(verification)
      .where(eq(verification.value, target.id));
    expect(rows.map((row) => row.id)).toEqual([`reset-${target.id}`]);
  });

  it("recusa o link do visitante também", async () => {
    demoOn();
    const admin = await insertUser(db, { role: "admin", sectorId: null });
    const visitor = await protectedAdmin(DEMO_VISITOR_EMAIL);

    const result = await resetFor(adminActor(admin.id), visitor.id);

    expect(result).toMatchObject({
      ok: false,
      message: DEMO_RESET_LINK_DISABLED_MESSAGE,
    });
  });

  it("na demonstração, o link fica desligado para TODA conta: quem se cadastrou também não tem a conta tomada por outro administrador", async () => {
    demoOn();
    const admin = await insertUser(db, { role: "admin", sectorId: null });
    const target = await insertUser(db, {
      role: "admin",
      sectorId: null,
      email: "colega@exemplo.test",
    });

    const result = await resetFor(adminActor(admin.id), target.id);

    expect(result).toEqual({
      ok: false,
      code: "FORBIDDEN",
      message: DEMO_RESET_LINK_DISABLED_MESSAGE,
    });
    expect(
      await db
        .select()
        .from(verification)
        .where(eq(verification.value, target.id)),
    ).toHaveLength(0);
  });

  it("sem a variável, quem não é do domínio reservado recebe o link normalmente", async () => {
    const admin = await insertUser(db, { role: "admin", sectorId: null });
    const target = await insertUser(db, {
      role: "admin",
      sectorId: null,
      email: "colega@exemplo.test",
    });

    const result = await resetFor(adminActor(admin.id), target.id);

    expect(result.ok).toBe(true);
    expect(
      await db
        .select()
        .from(verification)
        .where(eq(verification.value, target.id)),
    ).toHaveLength(1);
  });

  it("sem a variável, o e-mail do domínio reservado recebe o link normalmente (e o antigo cai)", async () => {
    const admin = await insertUser(db, { role: "admin", sectorId: null });
    const target = await protectedAdmin();

    const result = await resetFor(adminActor(admin.id), target.id);

    expect(result.ok).toBe(true);
    const rows = await db
      .select()
      .from(verification)
      .where(eq(verification.value, target.id));
    expect(rows).toHaveLength(1);
    expect(rows[0]?.id).not.toBe(`reset-${target.id}`);
  });

  it("operador segue negado como hoje, com a mensagem de sempre, na conta protegida ou fora dela", async () => {
    demoOn();
    const protectedTarget = await protectedAdmin();
    const plainTarget = await insertUser(db, {
      role: "admin",
      sectorId: null,
      email: "colega@exemplo.test",
    });

    for (const target of [protectedTarget, plainTarget]) {
      const result = await resetFor(operatorActor(), target.id);
      expect(result).toEqual({
        ok: false,
        code: "FORBIDDEN",
        message: PASSWORD_RESET_FORBIDDEN_MESSAGE,
      });
    }
    expect(await db.select().from(verification)).toHaveLength(1);
  });

  it("pessoa inexistente segue NOT_FOUND na demonstração", async () => {
    demoOn();
    const admin = await insertUser(db, { role: "admin", sectorId: null });

    const result = await resetFor(adminActor(admin.id), "nao-existe");

    expect(result).toMatchObject({ ok: false, code: "NOT_FOUND" });
  });
});
