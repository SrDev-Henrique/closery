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

import { user } from "@/db/schema/auth";
import type { Authz } from "@/features/authz/authz";

import { authzOf } from "../../../test/authz";
import { createTestDb, resetDb, type TestDb } from "../../../test/db";
import { insertSector, insertUser } from "../../../test/fixtures";
import { AVATAR_COMBO_INDEX } from "./avatarClaim";
import { AVATAR_RACE_MESSAGE, AVATAR_TAKEN_MESSAGE } from "./messages";
import { saveProfile } from "./saveProfile";
import type { SaveProfileInput } from "./schemas";

const NOW = new Date("2026-12-03T12:00:00.000Z");
const LATER = new Date("2026-12-10T09:30:00.000Z");
const BEFORE = new Date("2026-11-01T08:15:00.000Z");

const FACE = "11-03-08-02-20-00-00-06";
const OTHER_FACE = "12-03-08-02-20-00-00-06";

let client: PGlite;
let db: TestDb;
let sectorId: string;

beforeAll(async () => {
  ({ client, db } = await createTestDb());
});

afterAll(async () => {
  await client.close();
});

beforeEach(async () => {
  await resetDb(client);
  sectorId = (await insertSector(db, "ULD")).id;
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function person(
  input: {
    name?: string;
    avatarFace?: string | null;
    avatarBg?: string | null;
    profileCompletedAt?: Date | null;
    deactivatedAt?: Date | null;
  } = {},
): Promise<{ id: string; actor: Authz }> {
  const created = await insertUser(db, {
    role: "operator",
    sectorId,
    ...input,
  });
  return {
    id: created.id,
    actor: authzOf({ role: "operator", userId: created.id, sectorId }),
  };
}

async function readUser(id: string) {
  const [row] = await db.select().from(user).where(eq(user.id, id));
  if (!row) throw new Error("usuário não encontrado");
  return row;
}

function profile(
  name: string,
  avatar: SaveProfileInput["avatar"],
): SaveProfileInput {
  return { name, avatar };
}

describe("saveProfile: gravação", () => {
  it("primeiro acesso: grava nome e avatar e conclui o perfil (firstTime)", async () => {
    const ana = await person({ name: "Nome do convite" });

    const result = await saveProfile(
      db,
      NOW,
      ana.actor,
      profile("Ana Teste", { face: FACE, bg: "ffd5dc" }),
    );

    expect(result).toEqual({ ok: true, firstTime: true });
    const row = await readUser(ana.id);
    expect(row.name).toBe("Ana Teste");
    expect(row.avatarFace).toBe(FACE);
    expect(row.avatarBg).toBe("ffd5dc");
    expect(row.profileCompletedAt).toEqual(NOW);
  });

  it("primeiro acesso sem avatar (`null`): conclui o perfil, a pessoa fica com as iniciais", async () => {
    const ana = await person();

    const result = await saveProfile(db, NOW, ana.actor, profile("Ana", null));

    expect(result).toEqual({ ok: true, firstTime: true });
    const row = await readUser(ana.id);
    expect(row.avatarFace).toBeNull();
    expect(row.avatarBg).toBeNull();
    expect(row.profileCompletedAt).toEqual(NOW);
  });

  it("segunda vez: firstTime é falso e profile_completed_at fica como estava", async () => {
    const ana = await person({ profileCompletedAt: BEFORE });

    const result = await saveProfile(
      db,
      LATER,
      ana.actor,
      profile("Ana Nova", { face: FACE, bg: "ffd5dc" }),
    );

    expect(result).toEqual({ ok: true, firstTime: false });
    const row = await readUser(ana.id);
    expect(row.name).toBe("Ana Nova");
    expect(row.profileCompletedAt).toEqual(BEFORE);
  });

  it("duas gravações seguidas: só a primeira marca firstTime e a data é a da primeira", async () => {
    const ana = await person();

    const first = await saveProfile(db, NOW, ana.actor, profile("Ana", null));
    const second = await saveProfile(
      db,
      LATER,
      ana.actor,
      profile("Ana B", null),
    );

    expect(first).toEqual({ ok: true, firstTime: true });
    expect(second).toEqual({ ok: true, firstTime: false });
    expect((await readUser(ana.id)).profileCompletedAt).toEqual(NOW);
  });

  it("aceita o nome de 1 caractere e o de 40, e o rosto com todas as partes no máximo", async () => {
    const ana = await person();
    const maxFace = "30-05-13-20-30-12-11-25";

    const forty = "a".repeat(40);
    expect(
      (
        await saveProfile(
          db,
          NOW,
          ana.actor,
          profile(forty, { face: maxFace, bg: "cfd8dc" }),
        )
      ).ok,
    ).toBe(true);
    expect(await readUser(ana.id)).toMatchObject({
      name: forty,
      avatarFace: maxFace,
      avatarBg: "cfd8dc",
    });

    const minFace = "01-01-01-01-01-00-00-01";
    expect(
      (
        await saveProfile(
          db,
          NOW,
          ana.actor,
          profile("A", { face: minFace, bg: "b6e3f4" }),
        )
      ).ok,
    ).toBe(true);
    expect(await readUser(ana.id)).toMatchObject({
      name: "A",
      avatarFace: minFace,
      avatarBg: "b6e3f4",
    });
  });

  it("só a linha de quem salva muda: as outras pessoas ficam como estavam", async () => {
    const ana = await person({ name: "Ana" });
    const bruno = await person({
      name: "Bruno",
      avatarFace: OTHER_FACE,
      avatarBg: "b6e3f4",
      profileCompletedAt: BEFORE,
    });
    const carla = await person({ name: "Carla" });
    const before = await readUser(bruno.id);
    const beforeCarla = await readUser(carla.id);

    await saveProfile(
      db,
      NOW,
      ana.actor,
      profile("Ana Teste", { face: FACE, bg: "ffd5dc" }),
    );

    expect(await readUser(bruno.id)).toEqual(before);
    expect(await readUser(carla.id)).toEqual(beforeCarla);
  });

  it("não mexe em perfil, papel, setor nem e-mail de quem salva", async () => {
    const ana = await person({ name: "Ana" });
    const before = await readUser(ana.id);

    await saveProfile(db, NOW, ana.actor, profile("Ana Teste", null));

    const after = await readUser(ana.id);
    expect(after.role).toBe(before.role);
    expect(after.sectorId).toBe(before.sectorId);
    expect(after.email).toBe(before.email);
    expect(after.deactivatedAt).toBe(before.deactivatedAt);
  });

  it("quem não existe (sessão de um usuário apagado): NOT_FOUND e nada gravado", async () => {
    const ghost = authzOf({
      role: "operator",
      userId: "nao-existe",
      sectorId,
    });
    const bystander = await person({ name: "Ana" });
    const before = await readUser(bystander.id);

    const result = await saveProfile(
      db,
      NOW,
      ghost,
      profile("Fantasma", { face: FACE, bg: "ffd5dc" }),
    );

    expect(result).toMatchObject({ ok: false, code: "NOT_FOUND" });
    expect(await readUser(bystander.id)).toEqual(before);
  });
});

describe("saveProfile: unicidade da combinação (rosto + fundo)", () => {
  it("o mesmo rosto com outro fundo passa", async () => {
    await person({ avatarFace: FACE, avatarBg: "ffd5dc" });
    const bruno = await person();

    const result = await saveProfile(
      db,
      NOW,
      bruno.actor,
      profile("Bruno", { face: FACE, bg: "b6e3f4" }),
    );

    expect(result).toEqual({ ok: true, firstTime: true });
    expect(await readUser(bruno.id)).toMatchObject({
      avatarFace: FACE,
      avatarBg: "b6e3f4",
    });
  });

  it("outro rosto com o mesmo fundo passa", async () => {
    await person({ avatarFace: FACE, avatarBg: "ffd5dc" });
    const bruno = await person();

    const result = await saveProfile(
      db,
      NOW,
      bruno.actor,
      profile("Bruno", { face: OTHER_FACE, bg: "ffd5dc" }),
    );

    expect(result.ok).toBe(true);
  });

  it("a mesma combinação de outra pessoa: AVATAR_TAKEN no campo avatar, nada gravado", async () => {
    await person({
      name: "Ana",
      avatarFace: FACE,
      avatarBg: "ffd5dc",
      profileCompletedAt: BEFORE,
    });
    const bruno = await person({ name: "Nome do convite" });
    const before = await readUser(bruno.id);

    const result = await saveProfile(
      db,
      NOW,
      bruno.actor,
      profile("Bruno Novo", { face: FACE, bg: "ffd5dc" }),
    );

    expect(result).toEqual({
      ok: false,
      code: "AVATAR_TAKEN",
      message: AVATAR_TAKEN_MESSAGE,
      fieldErrors: { avatar: AVATAR_TAKEN_MESSAGE },
    });
    // Nem o nome, nem o fim do primeiro acesso: a gravação inteira é recusada.
    expect(await readUser(bruno.id)).toEqual(before);
  });

  it("a combinação de uma pessoa desativada também conta (o índice único conta)", async () => {
    await person({
      avatarFace: FACE,
      avatarBg: "ffd5dc",
      deactivatedAt: BEFORE,
    });
    const bruno = await person();

    const result = await saveProfile(
      db,
      NOW,
      bruno.actor,
      profile("Bruno", { face: FACE, bg: "ffd5dc" }),
    );

    expect(result).toMatchObject({ ok: false, code: "AVATAR_TAKEN" });
    expect((await readUser(bruno.id)).avatarFace).toBeNull();
  });

  it("duas gravações seguidas da mesma combinação: a primeira fica, a segunda é recusada sem escrever", async () => {
    const ana = await person();
    const bruno = await person({ name: "Nome do convite" });
    const combo = { face: FACE, bg: "ffd5dc" };

    const first = await saveProfile(db, NOW, ana.actor, profile("Ana", combo));
    const second = await saveProfile(
      db,
      LATER,
      bruno.actor,
      profile("Bruno", combo),
    );

    expect(first.ok).toBe(true);
    expect(second).toMatchObject({ ok: false, code: "AVATAR_TAKEN" });
    expect(await readUser(ana.id)).toMatchObject({
      name: "Ana",
      avatarFace: FACE,
      avatarBg: "ffd5dc",
    });
    expect(await readUser(bruno.id)).toMatchObject({
      name: "Nome do convite",
      avatarFace: null,
      avatarBg: null,
      profileCompletedAt: null,
    });
  });

  it("a própria combinação, regravada, passa (nome novo, mesmo avatar)", async () => {
    const ana = await person({
      name: "Ana",
      avatarFace: FACE,
      avatarBg: "ffd5dc",
      profileCompletedAt: BEFORE,
    });

    const result = await saveProfile(
      db,
      NOW,
      ana.actor,
      profile("Ana Maria", { face: FACE, bg: "ffd5dc" }),
    );

    expect(result).toEqual({ ok: true, firstTime: false });
    expect(await readUser(ana.id)).toMatchObject({
      name: "Ana Maria",
      avatarFace: FACE,
      avatarBg: "ffd5dc",
    });
  });

  it("remover o avatar libera a combinação para outra pessoa", async () => {
    const ana = await person({
      avatarFace: FACE,
      avatarBg: "ffd5dc",
      profileCompletedAt: BEFORE,
    });
    const bruno = await person();
    const combo = { face: FACE, bg: "ffd5dc" };

    expect(
      await saveProfile(db, NOW, bruno.actor, profile("Bruno", combo)),
    ).toMatchObject({ ok: false, code: "AVATAR_TAKEN" });

    const removed = await saveProfile(db, NOW, ana.actor, profile("Ana", null));
    expect(removed.ok).toBe(true);
    expect(await readUser(ana.id)).toMatchObject({
      avatarFace: null,
      avatarBg: null,
    });

    const retry = await saveProfile(
      db,
      LATER,
      bruno.actor,
      profile("Bruno", combo),
    );
    expect(retry.ok).toBe(true);
    expect(await readUser(bruno.id)).toMatchObject({
      avatarFace: FACE,
      avatarBg: "ffd5dc",
    });
  });

  it("remover o avatar nunca desfaz o perfil concluído", async () => {
    const ana = await person({
      avatarFace: FACE,
      avatarBg: "ffd5dc",
      profileCompletedAt: BEFORE,
    });

    await saveProfile(db, NOW, ana.actor, profile("Ana", null));

    expect((await readUser(ana.id)).profileCompletedAt).toEqual(BEFORE);
  });

  it("trocar de avatar libera a combinação antiga", async () => {
    const ana = await person({
      avatarFace: FACE,
      avatarBg: "ffd5dc",
      profileCompletedAt: BEFORE,
    });
    const bruno = await person();

    await saveProfile(
      db,
      NOW,
      ana.actor,
      profile("Ana", { face: FACE, bg: "b6e3f4" }),
    );
    const result = await saveProfile(
      db,
      LATER,
      bruno.actor,
      profile("Bruno", { face: FACE, bg: "ffd5dc" }),
    );

    expect(result.ok).toBe(true);
  });
});

describe("saveProfile: corrida (o índice único recusa o que a pré-checagem não viu)", () => {
  // A pré-checagem não vê a gravação de outra transação em andamento. Aqui a segunda leitura (a do
  // rival) devolve vazio, como se a outra pessoa ainda não tivesse gravado; o UPDATE então bate no
  // índice único do banco.
  function blindRivalCheck() {
    const realSelect = db.select.bind(db);
    let calls = 0;
    vi.spyOn(db, "select").mockImplementation(((...args: unknown[]) => {
      calls += 1;
      if (calls === 2) {
        return {
          from: () => ({ where: () => ({ limit: async () => [] }) }),
        };
      }
      return (realSelect as (...a: unknown[]) => unknown)(...args);
    }) as never);
  }

  it("23505 no índice da combinação vira AVATAR_RACE, nada é gravado", async () => {
    await person({ avatarFace: FACE, avatarBg: "ffd5dc" });
    const bruno = await person({ name: "Nome do convite" });
    const before = await readUser(bruno.id);
    blindRivalCheck();

    const result = await saveProfile(
      db,
      NOW,
      bruno.actor,
      profile("Bruno", { face: FACE, bg: "ffd5dc" }),
    );

    expect(result).toEqual({
      ok: false,
      code: "AVATAR_RACE",
      message: AVATAR_RACE_MESSAGE,
      fieldErrors: { avatar: AVATAR_RACE_MESSAGE },
    });
    vi.restoreAllMocks();
    expect(await readUser(bruno.id)).toEqual(before);
  });

  it("o nome do índice é o da migração 0006", () => {
    expect(AVATAR_COMBO_INDEX).toBe("user_avatar_combo_unique");
  });

  it("outro erro do banco não é engolido: sobe para o runAction tratar", async () => {
    const ana = await person();
    const boom = new Error("falha de conexão");
    vi.spyOn(db, "update").mockImplementation((() => {
      throw boom;
    }) as never);

    await expect(
      saveProfile(db, NOW, ana.actor, profile("Ana", null)),
    ).rejects.toBe(boom);
  });

  it("23505 de OUTRO índice também sobe (só o da combinação vira AVATAR_RACE)", async () => {
    const ana = await person();
    const other = Object.assign(new Error("duplicado"), {
      cause: { code: "23505", constraint: "user_email_unique" },
    });
    vi.spyOn(db, "update").mockImplementation((() => {
      throw other;
    }) as never);

    await expect(
      saveProfile(db, NOW, ana.actor, profile("Ana", null)),
    ).rejects.toBe(other);
  });
});
