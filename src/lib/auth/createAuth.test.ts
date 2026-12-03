import type { PGlite } from "@electric-sql/pglite";
import type { BetterAuthOptions } from "better-auth";
import { eq } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { invite, user } from "@/db/schema";
import { enabledSocialProviders } from "@/lib/auth/env";
import { INVITE_COOKIE } from "@/lib/auth/inviteCookie";
import type { Role } from "@/lib/roles";
import {
  createTestAuth,
  sessionCookieOf,
  signUpWithInvite,
  TEST_AUTH_ENV,
} from "../../../test/auth";
import { createTestDb, resetDb, type TestDb } from "../../../test/db";
import { insertInvite, insertSector, insertUser } from "../../../test/fixtures";
import { createAuth, inviteSignupData } from "./createAuth";

const PASSWORD = "senha-segura-123";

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

// `auth.options` tem o tipo literal da configuração; aqui só lemos como o
// tipo geral para inspecionar campos opcionais.
function optionsOf(instance: {
  options: BetterAuthOptions;
}): BetterAuthOptions {
  return instance.options;
}

function newPerson(email: string) {
  return { name: "Pessoa Teste", email, password: PASSWORD };
}

async function allUsers() {
  return db.select().from(user);
}

async function inviteRow(id: string) {
  const [row] = await db.select().from(invite).where(eq(invite.id, id));
  if (!row) throw new Error("convite sumiu");
  return row;
}

describe("cadastro: o convite é o portão", () => {
  it("sem cookie: 403 SIGNUP_INVITE_ONLY e nada é criado", async () => {
    await expect(
      signUpWithInvite(auth, null, newPerson("a@example.com")),
    ).rejects.toMatchObject({
      statusCode: 403,
      body: { code: "SIGNUP_INVITE_ONLY" },
    });
    expect(await allUsers()).toHaveLength(0);
  });

  it("cookie com lixo (token malformado): 403 e nada é criado", async () => {
    await expect(
      signUpWithInvite(auth, "isto-nao-e-um-token", newPerson("a@example.com")),
    ).rejects.toMatchObject({
      statusCode: 403,
      body: { code: "SIGNUP_INVITE_ONLY" },
    });
    expect(await allUsers()).toHaveLength(0);
  });

  it("token bem formado mas inexistente: 403", async () => {
    await expect(
      signUpWithInvite(auth, "A".repeat(43), newPerson("a@example.com")),
    ).rejects.toMatchObject({
      statusCode: 403,
      body: { code: "SIGNUP_INVITE_ONLY" },
    });
    expect(await allUsers()).toHaveLength(0);
  });

  it("convite de admin: user.role admin, sectorId null, e-mail NÃO verificado, convite gasto e ligado ao usuário", async () => {
    const { id, token } = await insertInvite(db, {
      role: "admin",
      now: new Date(),
    });

    await signUpWithInvite(auth, token, newPerson("admin@example.com"));

    const [created] = await allUsers();
    // O convite não é atrelado a um endereço: quem cadastra por e-mail e senha
    // pode digitar qualquer e-mail, então ele não vira "verificado".
    expect(created).toMatchObject({
      email: "admin@example.com",
      role: "admin",
      sectorId: null,
      emailVerified: false,
      deactivatedAt: null,
    });
    const row = await inviteRow(id);
    expect(row.usedAt).toBeInstanceOf(Date);
    expect(row.usedBy).toBe(created?.id);
  });

  it("convite de operador: herda o setor do convite", async () => {
    const sector = await insertSector(db, "Setor do convite");
    const { token } = await insertInvite(db, {
      role: "operator",
      sectorId: sector.id,
      now: new Date(),
    });

    await signUpWithInvite(auth, token, newPerson("op@example.com"));

    const [created] = await allUsers();
    expect(created).toMatchObject({ role: "operator", sectorId: sector.id });
  });

  it.each([
    ["expirado", { expiresAt: new Date(Date.now() - 1000) }],
    ["já usado", { usedAt: new Date() }],
    ["cancelado", { cancelledAt: new Date() }],
  ])("convite %s: 403 e nada é criado", async (_label, patch) => {
    const { id, token } = await insertInvite(db, { role: "admin", ...patch });
    const before = await inviteRow(id);

    await expect(
      signUpWithInvite(auth, token, newPerson("x@example.com")),
    ).rejects.toMatchObject({
      statusCode: 403,
      body: { code: "SIGNUP_INVITE_ONLY" },
    });

    expect(await allUsers()).toHaveLength(0);
    expect(await inviteRow(id)).toEqual(before);
  });

  it("o mesmo convite não serve para duas contas", async () => {
    const { token } = await insertInvite(db, { role: "admin" });
    await signUpWithInvite(auth, token, newPerson("primeira@example.com"));

    await expect(
      signUpWithInvite(auth, token, newPerson("segunda@example.com")),
    ).rejects.toMatchObject({
      statusCode: 403,
      body: { code: "SIGNUP_INVITE_ONLY" },
    });
    expect(await allUsers()).toHaveLength(1);
  });

  it("e-mail já cadastrado: erro USER_ALREADY_EXISTS* e o convite NÃO é gasto", async () => {
    const first = await insertInvite(db, { role: "admin" });
    await signUpWithInvite(auth, first.token, newPerson("dono@example.com"));
    const second = await insertInvite(db, { role: "admin" });

    await expect(
      signUpWithInvite(auth, second.token, newPerson("dono@example.com")),
    ).rejects.toMatchObject({
      body: { code: expect.stringMatching(/^USER_ALREADY_EXISTS/) },
    });
    // maiúsculas no e-mail não burlam a checagem
    await expect(
      signUpWithInvite(auth, second.token, newPerson("DONO@Example.com")),
    ).rejects.toMatchObject({
      body: { code: expect.stringMatching(/^USER_ALREADY_EXISTS/) },
    });

    const row = await inviteRow(second.id);
    expect(row.usedAt).toBeNull();
    expect(row.usedBy).toBeNull();

    // o segundo convite continua servindo para outra pessoa
    await signUpWithInvite(auth, second.token, newPerson("outra@example.com"));
    expect(await allUsers()).toHaveLength(2);
  });

  it("o cliente não escolhe o papel: role admin no body com convite de operador continua operator", async () => {
    const sector = await insertSector(db);
    const { token } = await insertInvite(db, {
      role: "operator",
      sectorId: sector.id,
    });

    const body = { ...newPerson("op@example.com"), role: "admin" };
    await auth.api.signUpEmail({
      body,
      headers: new Headers({ cookie: `${INVITE_COOKIE}=${token}` }),
    });

    const [created] = await allUsers();
    expect(created).toMatchObject({ role: "operator", sectorId: sector.id });
  });

  it("o cliente não escolhe o setor: sectorId no body é recusado e o convite não é gasto", async () => {
    const own = await insertSector(db);
    const other = await insertSector(db);
    const { id, token } = await insertInvite(db, {
      role: "operator",
      sectorId: own.id,
    });

    const body = { ...newPerson("op@example.com"), sectorId: other.id };
    await expect(
      auth.api.signUpEmail({
        body,
        headers: new Headers({ cookie: `${INVITE_COOKIE}=${token}` }),
      }),
    ).rejects.toMatchObject({ statusCode: 400 });

    expect(await allUsers()).toHaveLength(0);
    expect((await inviteRow(id)).usedAt).toBeNull();
  });

  it("senha curta (7) é recusada antes de gastar o convite; 8 passa", async () => {
    const { id, token } = await insertInvite(db, { role: "admin" });

    await expect(
      signUpWithInvite(auth, token, {
        ...newPerson("a@example.com"),
        password: "1234567",
      }),
    ).rejects.toMatchObject({ body: { code: "PASSWORD_TOO_SHORT" } });
    expect((await inviteRow(id)).usedAt).toBeNull();

    await signUpWithInvite(auth, token, {
      ...newPerson("a@example.com"),
      password: "12345678",
    });
    expect(await allUsers()).toHaveLength(1);
  });

  it("fora de uma requisição (sem contexto) a criação de usuário é recusada", async () => {
    const context = await auth.$context;
    await expect(
      context.internalAdapter.createUser(
        {
          name: "Sem Contexto",
          email: "semcontexto@example.com",
          emailVerified: true,
        },
        { method: "email-password" },
      ),
    ).rejects.toMatchObject({ body: { code: "SIGNUP_INVITE_ONLY" } });
    expect(await allUsers()).toHaveLength(0);
  });
});

describe("login e sessão", () => {
  it("getSession com o cookie de sessão traz role e sectorId", async () => {
    const sector = await insertSector(db);
    const { token } = await insertInvite(db, {
      role: "operator",
      sectorId: sector.id,
    });
    await signUpWithInvite(auth, token, newPerson("op@example.com"));

    const { headers } = await auth.api.signInEmail({
      body: { email: "op@example.com", password: PASSWORD },
      returnHeaders: true,
    });
    const session = await auth.api.getSession({
      headers: new Headers({ cookie: sessionCookieOf(headers) }),
    });

    expect(session?.user).toMatchObject({
      email: "op@example.com",
      role: "operator",
      sectorId: sector.id,
      deactivatedAt: null,
    });
  });

  it("o usuário novo nasce com o perfil por completar e sem avatar; getSession traz profileCompletedAt nulo", async () => {
    const { token } = await insertInvite(db, { role: "admin" });
    await signUpWithInvite(auth, token, newPerson("novo@example.com"));
    const [created] = await allUsers();
    expect(created).toMatchObject({
      profileCompletedAt: null,
      avatarFace: null,
      avatarBg: null,
    });

    const { headers } = await auth.api.signInEmail({
      body: { email: "novo@example.com", password: PASSWORD },
      returnHeaders: true,
    });
    const session = await auth.api.getSession({
      headers: new Headers({ cookie: sessionCookieOf(headers) }),
    });
    expect(session?.user.profileCompletedAt).toBeNull();

    const done = new Date("2026-12-03T10:00:00.000Z");
    await db.update(user).set({ profileCompletedAt: done });
    const after = await auth.api.getSession({
      headers: new Headers({ cookie: sessionCookieOf(headers) }),
    });
    expect(after?.user.profileCompletedAt).toEqual(done);
  });

  it("getSession traz o avatar montado (avatarFace e avatarBg), nulo enquanto a pessoa não montou um", async () => {
    const { token } = await insertInvite(db, { role: "admin" });
    await signUpWithInvite(auth, token, newPerson("avatar@example.com"));
    const { headers } = await auth.api.signInEmail({
      body: { email: "avatar@example.com", password: PASSWORD },
      returnHeaders: true,
    });
    const headersOf = () => new Headers({ cookie: sessionCookieOf(headers) });

    const before = await auth.api.getSession({ headers: headersOf() });
    expect(before?.user.avatarFace).toBeNull();
    expect(before?.user.avatarBg).toBeNull();

    await db
      .update(user)
      .set({ avatarFace: "11-03-08-02-20-00-00-06", avatarBg: "ffd5dc" });
    const after = await auth.api.getSession({ headers: headersOf() });
    expect(after?.user.avatarFace).toBe("11-03-08-02-20-00-00-06");
    expect(after?.user.avatarBg).toBe("ffd5dc");
  });

  it("sem cookie de sessão, getSession devolve null", async () => {
    expect(await auth.api.getSession({ headers: new Headers() })).toBeNull();
  });

  it("senha errada: 401 INVALID_EMAIL_OR_PASSWORD", async () => {
    const { token } = await insertInvite(db, { role: "admin" });
    await signUpWithInvite(auth, token, newPerson("a@example.com"));

    await expect(
      auth.api.signInEmail({
        body: { email: "a@example.com", password: "senha-errada-123" },
      }),
    ).rejects.toMatchObject({
      statusCode: 401,
      body: { code: "INVALID_EMAIL_OR_PASSWORD" },
    });
  });

  it("usuário desativado: signInEmail responde 403 ACCOUNT_DEACTIVATED e não abre sessão", async () => {
    const { token } = await insertInvite(db, { role: "admin" });
    await signUpWithInvite(auth, token, newPerson("a@example.com"));
    await db.update(user).set({ deactivatedAt: new Date() });

    await expect(
      auth.api.signInEmail({
        body: { email: "a@example.com", password: PASSWORD },
      }),
    ).rejects.toMatchObject({
      statusCode: 403,
      body: { code: "ACCOUNT_DEACTIVATED" },
    });
    const sessions = await client.query(
      "SELECT count(*)::int AS n FROM session",
    );
    // só a sessão aberta pelo cadastro; o login recusado não criou outra
    expect(sessions.rows).toEqual([{ n: 1 }]);
  });

  it("e-mail sem conta de senha: INVALID_EMAIL_OR_PASSWORD, sem revelar se o e-mail existe", async () => {
    await insertUser(db, {
      role: "admin",
      sectorId: null,
      email: "so-banco@example.com",
    });
    await expect(
      auth.api.signInEmail({
        body: { email: "so-banco@example.com", password: PASSWORD },
      }),
    ).rejects.toMatchObject({ body: { code: "INVALID_EMAIL_OR_PASSWORD" } });
  });
});

// Better Auth 1.7.27: campo com `input: false` no corpo é 400 FIELD_NOT_ALLOWED.
const FIELD_NOT_ALLOWED = {
  statusCode: 400,
  body: { code: "FIELD_NOT_ALLOWED" },
};

describe("campos protegidos: input false vale também no updateUser", () => {
  async function signedInOperator() {
    const sector = await insertSector(db);
    const { token } = await insertInvite(db, {
      role: "operator",
      sectorId: sector.id,
    });
    const { headers } = (await auth.api.signUpEmail({
      body: newPerson("op@example.com"),
      headers: new Headers({ cookie: `${INVITE_COOKIE}=${token}` }),
      returnHeaders: true,
    })) as { headers: Headers };
    return {
      sector,
      headers: new Headers({ cookie: sessionCookieOf(headers) }),
    };
  }

  async function row() {
    const [created] = await db.select().from(user);
    if (!created) throw new Error("usuário sumiu");
    return created;
  }

  // O tipo de `body` só aceita campos com `input` ligado; o ataque real manda
  // qualquer JSON, então o teste também.
  function update(headers: Headers, body: Record<string, unknown>) {
    return auth.api.updateUser({ headers, body: body as { name?: string } });
  }

  it("operador não vira admin por updateUser", async () => {
    const { headers } = await signedInOperator();
    await expect(update(headers, { role: "admin" })).rejects.toMatchObject(
      FIELD_NOT_ALLOWED,
    );
    expect((await row()).role).toBe("operator");
  });

  it("operador não troca de setor por updateUser", async () => {
    const { headers, sector } = await signedInOperator();
    const other = await insertSector(db);
    await expect(update(headers, { sectorId: other.id })).rejects.toMatchObject(
      FIELD_NOT_ALLOWED,
    );
    expect((await row()).sectorId).toBe(sector.id);
  });

  it.each([
    ["Date", new Date()],
    ["ISO string", new Date().toISOString()],
  ])("operador não se desativa por updateUser (%s)", async (_label, value) => {
    const { headers } = await signedInOperator();
    await expect(
      update(headers, { deactivatedAt: value }),
    ).rejects.toMatchObject(FIELD_NOT_ALLOWED);
    expect((await row()).deactivatedAt).toBeNull();
  });

  it("usuário desativado com sessão viva não se reativa por updateUser", async () => {
    const { headers } = await signedInOperator();
    const when = new Date("2026-01-01T00:00:00.000Z");
    await db.update(user).set({ deactivatedAt: when });

    // O ramo `input: false` ignora valores falsy (`null`): 400 "No fields to
    // update". Com `input: true`, `null` reativaria o usuário.
    await expect(
      update(headers, { deactivatedAt: null }),
    ).rejects.toMatchObject({ statusCode: 400 });
    await expect(
      update(headers, { deactivatedAt: "2026-02-02T00:00:00.000Z" }),
    ).rejects.toMatchObject(FIELD_NOT_ALLOWED);
    expect((await row()).deactivatedAt).toEqual(when);
  });

  it.each([
    ["Date", new Date()],
    ["ISO string", new Date().toISOString()],
  ])("operador não conclui o próprio perfil por updateUser (%s): só a action do perfil grava", async (_label, value) => {
    const { headers } = await signedInOperator();
    await expect(
      update(headers, { profileCompletedAt: value }),
    ).rejects.toMatchObject(FIELD_NOT_ALLOWED);
    expect((await row()).profileCompletedAt).toBeNull();
  });

  it("o avatar não passa por updateUser: avatarFace e avatarBg no corpo não gravam nada", async () => {
    const { headers } = await signedInOperator();
    const before = await row();
    await expect(
      update(headers, {
        name: "Outro Nome",
        avatarFace: "11-03-08-02-20-00-00-06",
        avatarBg: "ffd5dc",
      }),
    ).rejects.toMatchObject(FIELD_NOT_ALLOWED);

    const after = await row();
    expect(after.avatarFace).toBeNull();
    expect(after.avatarBg).toBeNull();
    expect(after.name).toBe(before.name);
  });

  it("cadastro com profileCompletedAt no corpo: 400 FIELD_NOT_ALLOWED e nenhum usuário criado", async () => {
    const { token } = await insertInvite(db, { role: "admin" });
    await expect(
      auth.api.signUpEmail({
        body: {
          ...newPerson("novo@example.com"),
          profileCompletedAt: new Date().toISOString(),
        } as ReturnType<typeof newPerson>,
        headers: new Headers({ cookie: `${INVITE_COOKIE}=${token}` }),
      }),
    ).rejects.toMatchObject(FIELD_NOT_ALLOWED);
    expect(await allUsers()).toHaveLength(0);
  });

  it("cadastro com deactivatedAt no corpo: 400 FIELD_NOT_ALLOWED e nenhum usuário criado", async () => {
    const { token } = await insertInvite(db, { role: "admin" });
    await expect(
      auth.api.signUpEmail({
        body: {
          ...newPerson("novo@example.com"),
          deactivatedAt: new Date().toISOString(),
        } as ReturnType<typeof newPerson>,
        headers: new Headers({ cookie: `${INVITE_COOKIE}=${token}` }),
      }),
    ).rejects.toMatchObject(FIELD_NOT_ALLOWED);
    expect(await allUsers()).toHaveLength(0);
  });
});

describe("configuração", () => {
  it("sem variáveis sociais, nenhum provedor está ligado", () => {
    expect(optionsOf(auth).socialProviders).toEqual({});
    expect(enabledSocialProviders(TEST_AUTH_ENV)).toEqual([]);
  });

  it("com google e facebook, ambos ligados com disableImplicitSignUp", () => {
    const social = createTestAuth(db, {
      google: { clientId: "gid", clientSecret: "gsecret" },
      facebook: { clientId: "fid", clientSecret: "fsecret" },
    });
    expect(optionsOf(social).socialProviders).toEqual({
      google: {
        clientId: "gid",
        clientSecret: "gsecret",
        disableImplicitSignUp: true,
      },
      facebook: {
        clientId: "fid",
        clientSecret: "fsecret",
        disableImplicitSignUp: true,
      },
    });
  });

  it("só google configurado não liga o facebook", () => {
    const social = createTestAuth(db, {
      google: { clientId: "gid", clientSecret: "gsecret" },
    });
    expect(Object.keys(optionsOf(social).socialProviders ?? {})).toEqual([
      "google",
    ]);
  });

  it("e-mail e senha: mínimo 8 e sem recuperação de senha por e-mail", () => {
    expect(optionsOf(auth).emailAndPassword).toMatchObject({
      enabled: true,
      minPasswordLength: 8,
    });
    expect(optionsOf(auth).emailAndPassword?.sendResetPassword).toBeUndefined();
  });

  it("sem cookieCache e sem nextCookies (T7)", () => {
    expect(optionsOf(auth).session?.cookieCache).toBeUndefined();
    const ids = (optionsOf(auth).plugins ?? []).map((plugin) => plugin.id);
    expect(ids).toContain("passkey");
    expect(ids).not.toContain("next-cookies");
  });

  it("origem confiável é só a baseURL", () => {
    const custom = createTestAuth(db, { baseURL: "https://closery.app" });
    expect(optionsOf(custom).trustedOrigins).toEqual(["https://closery.app"]);
    expect(optionsOf(custom).baseURL).toBe("https://closery.app");
  });

  it("login social nunca vincula conta existente sozinho", () => {
    expect(
      optionsOf(auth).account?.accountLinking?.disableImplicitLinking,
    ).toBe(true);
  });

  it("rate limit: desligado fora de produção, ligado em produção com storage database", () => {
    expect(optionsOf(auth).rateLimit?.enabled).toBe(false);
    vi.stubEnv("NODE_ENV", "production");
    try {
      const prod = createAuth(db, TEST_AUTH_ENV);
      expect(optionsOf(prod).rateLimit).toMatchObject({
        enabled: true,
        storage: "database",
        window: 10,
        max: 100,
        customRules: {
          "/sign-in/email": { window: 60, max: 30 },
          "/sign-up/email": { window: 60, max: 10 },
        },
      });
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

describe("inviteSignupData (dados que o portão do convite grava)", () => {
  const grant: { role: Role; sectorId: string | null } = {
    role: "operator",
    sectorId: "11111111-1111-4111-8111-111111111111",
  };

  it("login social com e-mail verificado pelo provedor continua verificado", () => {
    const data = inviteSignupData(
      { email: "a@example.com", emailVerified: true },
      grant,
    );
    expect(data.emailVerified).toBe(true);
  });

  it("e-mail não verificado continua não verificado (o convite não verifica e-mail)", () => {
    const data = inviteSignupData(
      { email: "a@example.com", emailVerified: false },
      grant,
    );
    expect(data.emailVerified).toBe(false);
  });

  it("papel e setor vêm sempre do convite, nunca do que chegou no cadastro", () => {
    const data = inviteSignupData(
      {
        email: "a@example.com",
        emailVerified: false,
        role: "admin",
        sectorId: null,
      },
      grant,
    );
    expect(data).toMatchObject({ role: "operator", sectorId: grant.sectorId });
  });
});
