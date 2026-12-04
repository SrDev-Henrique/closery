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

import { invite, rateLimit, session, user } from "@/db/schema";
import {
  DEMO_EMAIL_DOMAIN,
  DEMO_MAX_ACCOUNTS,
} from "@/features/demo/constants";
import { INVITE_COOKIE } from "@/lib/auth/inviteCookie";

import {
  createTestAuth,
  sessionCookieOf,
  signUpWithInvite,
  TEST_AUTH_ENV,
} from "../../../test/auth";
import { createTestDb, resetDb, type TestDb } from "../../../test/db";
import { insertInvite, insertSector } from "../../../test/fixtures";
import { createAuth } from "./createAuth";

// O cadastro aberto da demonstração (`databaseHooks.user.create.before` com `CLOSERY_DEMO=1`). Sem a variável o
// portão do convite é o de sempre (`createAuth.test.ts` tem a bateria completa); aqui só o que a demo muda e a
// prova de que sem ela nada disso existe.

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

afterEach(() => {
  vi.unstubAllEnvs();
});

function demoOn(): void {
  vi.stubEnv("CLOSERY_DEMO", "1");
}

function newPerson(email: string) {
  return { name: "Pessoa Teste", email, password: PASSWORD };
}

// Cadastro como o navegador faria, mas SEM o cookie do convite.
function signUpOpen(email: string) {
  return auth.api.signUpEmail({
    body: newPerson(email),
    headers: new Headers(),
  });
}

async function allUsers() {
  return db.select().from(user);
}

// Enche a tabela de uma vez (o teto é de centenas de contas): admin, que não pede setor.
async function insertAccounts(count: number, domain: string, prefix: string) {
  if (count === 0) return;
  await db.insert(user).values(
    Array.from({ length: count }, (_, index) => ({
      id: `${prefix}-${index}`,
      name: `Conta ${prefix} ${index}`,
      email: `${prefix}-${index}@${domain}`,
      role: "admin" as const,
    })),
  );
}

describe("com CLOSERY_DEMO=1: cadastro aberto, sem convite", () => {
  it("cria a conta como administrador, sem setor, com o perfil por completar e o e-mail não verificado", async () => {
    demoOn();

    await signUpOpen("visita@exemplo.test");

    const [created] = await allUsers();
    expect(created).toMatchObject({
      email: "visita@exemplo.test",
      role: "admin",
      sectorId: null,
      emailVerified: false,
      deactivatedAt: null,
      profileCompletedAt: null,
    });
  });

  it("abre a sessão da conta nova (a pessoa entra direto)", async () => {
    demoOn();

    const { headers } = (await auth.api.signUpEmail({
      body: newPerson("visita@exemplo.test"),
      headers: new Headers(),
      returnHeaders: true,
    })) as { headers: Headers };

    const opened = await auth.api.getSession({
      headers: new Headers({ cookie: sessionCookieOf(headers) }),
    });
    expect(opened?.user).toMatchObject({
      email: "visita@exemplo.test",
      role: "admin",
    });
  });

  it("não exige nem consome convite: um convite de operador pendente com o cookie no navegador fica intacto e a conta é administradora", async () => {
    demoOn();
    const sector = await insertSector(db);
    const { id, token } = await insertInvite(db, {
      role: "operator",
      sectorId: sector.id,
      now: new Date(),
    });

    await signUpWithInvite(auth, token, newPerson("visita@exemplo.test"));

    const [created] = await allUsers();
    expect(created).toMatchObject({ role: "admin", sectorId: null });
    const [row] = await db.select().from(invite).where(eq(invite.id, id));
    expect(row).toMatchObject({ usedAt: null, usedBy: null });
  });

  it("o cliente não escolhe o papel: role operator no corpo é descartado e a conta sai administradora", async () => {
    demoOn();

    await auth.api.signUpEmail({
      body: {
        ...newPerson("visita@exemplo.test"),
        role: "operator",
      } as ReturnType<typeof newPerson>,
      headers: new Headers(),
    });

    const [created] = await allUsers();
    expect(created).toMatchObject({ role: "admin", sectorId: null });
  });

  it("o cliente não escolhe o setor: sectorId no corpo é recusado (400) e nada é criado", async () => {
    demoOn();
    const sector = await insertSector(db);

    await expect(
      auth.api.signUpEmail({
        body: {
          ...newPerson("visita@exemplo.test"),
          sectorId: sector.id,
        } as ReturnType<typeof newPerson>,
        headers: new Headers({ cookie: `${INVITE_COOKIE}=x` }),
      }),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(await allUsers()).toHaveLength(0);
  });

  it("e-mail já cadastrado segue recusado como sempre", async () => {
    demoOn();
    await signUpOpen("visita@exemplo.test");

    await expect(signUpOpen("VISITA@exemplo.test")).rejects.toMatchObject({
      body: { code: expect.stringMatching(/^USER_ALREADY_EXISTS/) },
    });
    expect(await allUsers()).toHaveLength(1);
  });

  it("fora de uma requisição (sem contexto) a criação continua recusada: o portão é fail-closed também na demo", async () => {
    demoOn();
    const context = await auth.$context;

    await expect(
      context.internalAdapter.createUser(
        {
          name: "Sem Contexto",
          email: "sem@exemplo.test",
          emailVerified: true,
        },
        { method: "email-password" },
      ),
    ).rejects.toMatchObject({ body: { code: "SIGNUP_INVITE_ONLY" } });
    expect(await allUsers()).toHaveLength(0);
  });

  it("lê a variável a cada cadastro: ligada abre, desligada na mesma instância volta a exigir convite", async () => {
    demoOn();
    await signUpOpen("primeira@exemplo.test");

    vi.stubEnv("CLOSERY_DEMO", "0");

    await expect(signUpOpen("segunda@exemplo.test")).rejects.toMatchObject({
      statusCode: 403,
      body: { code: "SIGNUP_INVITE_ONLY" },
    });
    expect(await allUsers()).toHaveLength(1);
  });
});

describe("com CLOSERY_DEMO=1: o domínio reservado é recusado", () => {
  it.each([
    `visitante@${DEMO_EMAIL_DOMAIN}`,
    `ana@${DEMO_EMAIL_DOMAIN}`,
    `ANA@${DEMO_EMAIL_DOMAIN.toUpperCase()}`,
  ])("%s: 403 SIGNUP_DEMO_EMAIL_RESERVED e nada é criado", async (email) => {
    demoOn();

    await expect(signUpOpen(email)).rejects.toMatchObject({
      statusCode: 403,
      body: { code: "SIGNUP_DEMO_EMAIL_RESERVED" },
    });
    expect(await allUsers()).toHaveLength(0);
  });

  it("o texto da recusa é o do mapa de mensagens de tela, em português", async () => {
    demoOn();

    await expect(signUpOpen(`ana@${DEMO_EMAIL_DOMAIN}`)).rejects.toMatchObject({
      body: {
        message: "Este e-mail é reservado à demonstração. Use outro e-mail.",
      },
    });
  });

  it("domínio parecido não é o reservado (subdomínio e sufixo)", async () => {
    demoOn();

    await signUpOpen(`ana@${DEMO_EMAIL_DOMAIN}.com`);
    await signUpOpen(`bia@outro-${DEMO_EMAIL_DOMAIN}`);

    expect(await allUsers()).toHaveLength(2);
  });
});

describe("com CLOSERY_DEMO=1: o teto de contas fora do domínio reservado", () => {
  it("abaixo do teto cria; no teto recusa (SIGNUP_DEMO_LIMIT) e nada é criado", async () => {
    demoOn();
    await insertAccounts(DEMO_MAX_ACCOUNTS - 1, "exemplo.test", "aberta");

    await signUpOpen("ultima@exemplo.test");
    expect(await allUsers()).toHaveLength(DEMO_MAX_ACCOUNTS);

    await expect(signUpOpen("excedente@exemplo.test")).rejects.toMatchObject({
      statusCode: 403,
      body: {
        code: "SIGNUP_DEMO_LIMIT",
        message: "O limite de contas da demonstração foi atingido.",
      },
    });
    expect(await allUsers()).toHaveLength(DEMO_MAX_ACCOUNTS);
  });

  it("as contas do domínio reservado não contam para o teto", async () => {
    demoOn();
    await insertAccounts(DEMO_MAX_ACCOUNTS + 5, DEMO_EMAIL_DOMAIN, "inventada");

    await signUpOpen("primeira@exemplo.test");

    expect(await allUsers()).toHaveLength(DEMO_MAX_ACCOUNTS + 6);
  });

  it("a caixa do domínio reservado não escapa da regra (conta gravada em maiúsculas segue sem contar)", async () => {
    demoOn();
    await insertAccounts(
      DEMO_MAX_ACCOUNTS,
      DEMO_EMAIL_DOMAIN.toUpperCase(),
      "inventada",
    );

    await signUpOpen("primeira@exemplo.test");

    expect(await allUsers()).toHaveLength(DEMO_MAX_ACCOUNTS + 1);
  });

  it("conta desativada também conta (desativar não abre vaga)", async () => {
    demoOn();
    await insertAccounts(DEMO_MAX_ACCOUNTS, "exemplo.test", "aberta");
    await db.update(user).set({ deactivatedAt: new Date() });

    await expect(signUpOpen("nova@exemplo.test")).rejects.toMatchObject({
      body: { code: "SIGNUP_DEMO_LIMIT" },
    });
  });

  it("o e-mail reservado é recusado antes do teto (a mensagem é a do domínio, não a do limite)", async () => {
    demoOn();
    await insertAccounts(DEMO_MAX_ACCOUNTS, "exemplo.test", "aberta");

    await expect(signUpOpen(`ana@${DEMO_EMAIL_DOMAIN}`)).rejects.toMatchObject({
      body: { code: "SIGNUP_DEMO_EMAIL_RESERVED" },
    });
  });
});

describe("sem CLOSERY_DEMO=1: o portão do convite é o de sempre", () => {
  it("cadastro sem convite é recusado (SIGNUP_INVITE_ONLY) e nada é criado", async () => {
    await expect(signUpOpen("visita@exemplo.test")).rejects.toMatchObject({
      statusCode: 403,
      body: { code: "SIGNUP_INVITE_ONLY" },
    });
    expect(await allUsers()).toHaveLength(0);
  });

  it.each([
    "0",
    "",
    "true",
    " 1",
  ])("CLOSERY_DEMO=%j não abre o cadastro", async (value) => {
    vi.stubEnv("CLOSERY_DEMO", value);

    await expect(signUpOpen("visita@exemplo.test")).rejects.toMatchObject({
      body: { code: "SIGNUP_INVITE_ONLY" },
    });
    expect(await allUsers()).toHaveLength(0);
  });

  it("o e-mail do domínio reservado não é tratado de forma especial: sem convite, o mesmo 403 do convite", async () => {
    await expect(signUpOpen(`ana@${DEMO_EMAIL_DOMAIN}`)).rejects.toMatchObject({
      body: { code: "SIGNUP_INVITE_ONLY" },
    });
  });

  it("o teto não existe: com convite cria mesmo acima dele", async () => {
    await insertAccounts(DEMO_MAX_ACCOUNTS + 1, "exemplo.test", "aberta");
    const { token } = await insertInvite(db, { role: "admin" });

    await signUpWithInvite(auth, token, newPerson("convidada@exemplo.test"));

    expect(await allUsers()).toHaveLength(DEMO_MAX_ACCOUNTS + 2);
  });

  it("com convite, papel e setor vêm dele, como sempre", async () => {
    const sector = await insertSector(db);
    const { token } = await insertInvite(db, {
      role: "operator",
      sectorId: sector.id,
      now: new Date(),
    });

    await signUpWithInvite(auth, token, newPerson("op@exemplo.test"));

    const [created] = await allUsers();
    expect(created).toMatchObject({ role: "operator", sectorId: sector.id });
  });
});

describe("o rate limit do /sign-up/email continua valendo na demonstração", () => {
  async function postSignUp(
    instance: ReturnType<typeof createTestAuth>,
    email: string,
  ) {
    return instance.handler(
      new Request(`${TEST_AUTH_ENV.baseURL}/api/auth/sign-up/email`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: TEST_AUTH_ENV.baseURL,
          "x-forwarded-for": "203.0.113.50",
        },
        body: JSON.stringify(newPerson(email)),
      }),
    );
  }

  it("em produção: 10 por minuto por IP, e o 11º toma 429 (a regra é a mesma, a demo não a afrouxa)", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const production = createAuth(db, TEST_AUTH_ENV);
    vi.unstubAllEnvs();
    demoOn();

    // E-mail reservado: o hook recusa antes de gravar e de gastar a criptografia da senha.
    const statuses: number[] = [];
    for (let index = 0; index < 11; index += 1) {
      const response = await postSignUp(
        production,
        `ana${index}@${DEMO_EMAIL_DOMAIN}`,
      );
      statuses.push(response.status);
    }

    expect(statuses.slice(0, 10).every((status) => status === 403)).toBe(true);
    expect(statuses[10]).toBe(429);
    const rows = await db.select().from(rateLimit);
    expect(rows.map((row) => row.key)).toEqual(["203.0.113.50|/sign-up/email"]);
    expect(await db.select().from(session)).toHaveLength(0);
  });
});
