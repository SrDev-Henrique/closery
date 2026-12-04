import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from "vitest";

import { account, rateLimit, session } from "@/db/schema/auth";
import type { Auth } from "@/lib/auth/createAuth";

import { createTestAuth, sessionCookieOf } from "../../../test/auth";
import { createTestDb, resetDb, type TestDb } from "../../../test/db";
import { insertUser } from "../../../test/fixtures";
import { DEMO_VISITOR_EMAIL, DEMO_VISITOR_NAME } from "./constants";
import { VISITOR_UNAVAILABLE_MESSAGE } from "./messages";

const mocks = vi.hoisted(() => ({
  auth: { current: null as unknown },
  database: { current: undefined as unknown },
  touchedDb: vi.fn(),
  requestHeaders: { current: undefined as unknown as Headers },
  headersRead: vi.fn(),
  cookiesRead: vi.fn(),
  jar: { current: undefined as unknown },
}));

vi.mock("@/lib/auth", () => ({
  get auth() {
    return mocks.auth.current;
  },
}));
vi.mock("@/db", () => ({
  get db() {
    mocks.touchedDb();
    return mocks.database.current;
  },
}));
vi.mock("next/headers", () => ({
  headers: async () => {
    mocks.headersRead();
    return mocks.requestHeaders.current;
  },
  cookies: async () => {
    mocks.cookiesRead();
    return mocks.jar.current;
  },
}));

import { signInAsVisitorAction } from "./visitorLogin";

const VISITOR_PASSWORD = "senha-do-visitante-9f3k2";
const VISITOR_IP = "203.0.113.9";

let client: PGlite;
let db: TestDb;
let auth: Auth;
let response: NextResponse;
let consoleError: MockInstance;
let consoleLog: MockInstance;

beforeAll(async () => {
  ({ client, db } = await createTestDb());
  auth = createTestAuth(db);
  mocks.auth.current = auth;
  mocks.database.current = db;
});

afterAll(async () => {
  await client.close();
});

beforeEach(async () => {
  await resetDb(client);
  mocks.touchedDb.mockReset();
  mocks.headersRead.mockReset();
  mocks.cookiesRead.mockReset();
  mocks.requestHeaders.current = new Headers({
    "x-forwarded-for": VISITOR_IP,
    "user-agent": "NavegadorDeTeste/1.0",
  });
  // O `cookies()` do Next, com a serialização de verdade do Set-Cookie (o `ResponseCookies` do próprio Next).
  response = new NextResponse();
  mocks.jar.current = response.cookies;
  consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  consoleLog = vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

function demoOn(options: { password?: string | undefined } = {}): void {
  vi.stubEnv("CLOSERY_DEMO", "1");
  vi.stubEnv(
    "DEMO_VISITOR_PASSWORD",
    "password" in options ? options.password : VISITOR_PASSWORD,
  );
}

// A conta fixa do visitante, com a senha do ambiente (a conta de login é a de e-mail e senha do Better Auth).
async function createVisitor(
  options: { password?: string; deactivatedAt?: Date } = {},
) {
  const created = await insertUser(db, {
    role: "admin",
    sectorId: null,
    name: DEMO_VISITOR_NAME,
    email: DEMO_VISITOR_EMAIL,
    profileCompletedAt: new Date(),
    deactivatedAt: options.deactivatedAt ?? null,
  });
  const context = await auth.$context;
  await db.insert(account).values({
    id: `credencial-${created.id}`,
    accountId: created.id,
    providerId: "credential",
    userId: created.id,
    password: await context.password.hash(options.password ?? VISITOR_PASSWORD),
  });
  return created;
}

function setCookieLines(): string[] {
  return response.headers.getSetCookie();
}

// Tudo o que a action poderia ter deixado escapar: o corpo devolvido, os cookies e o que foi para o log.
function everythingVisible(result: unknown): string {
  return [
    JSON.stringify(result),
    ...setCookieLines(),
    ...consoleError.mock.calls.flat().map(String),
    ...consoleLog.mock.calls.flat().map(String),
  ].join("\n");
}

describe("signInAsVisitorAction: com a demonstração ligada", () => {
  it("entra na conta fixa: devolve só o destino e grava o cookie de sessão que o Better Auth reconhece", async () => {
    demoOn();
    const visitor = await createVisitor();

    const result = await signInAsVisitorAction();

    expect(result).toEqual({ ok: true, destination: "/" });
    const lines = setCookieLines();
    expect(lines.some((line) => line.includes("session_token="))).toBe(true);
    const opened = await auth.api.getSession({
      headers: new Headers({ cookie: sessionCookieOf(response.headers) }),
    });
    expect(opened?.user).toMatchObject({
      id: visitor.id,
      email: DEMO_VISITOR_EMAIL,
      role: "admin",
    });
  });

  it("o cookie de sessão é httpOnly, SameSite=Lax e vale no site todo", async () => {
    demoOn();
    await createVisitor();

    await signInAsVisitorAction();

    const line = setCookieLines().find((entry) =>
      entry.includes("session_token="),
    );
    expect(line).toMatch(/HttpOnly/i);
    expect(line).toMatch(/SameSite=lax/i);
    expect(line).toMatch(/Path=\//);
  });

  it("a sessão guarda o IP e o navegador da requisição (para o log de quem entrou)", async () => {
    demoOn();
    const visitor = await createVisitor();

    await signInAsVisitorAction();

    const [row] = await db
      .select()
      .from(session)
      .where(eq(session.userId, visitor.id));
    expect(row).toMatchObject({
      ipAddress: VISITOR_IP,
      userAgent: "NavegadorDeTeste/1.0",
    });
  });

  it("a senha nunca sai: nem no retorno, nem no cookie, nem no log", async () => {
    demoOn();
    await createVisitor();

    const ok = await signInAsVisitorAction();
    expect(everythingVisible(ok)).not.toContain(VISITOR_PASSWORD);

    // E nos caminhos de falha (senha trocada no ambiente, conta sumida), onde o log escreve.
    vi.stubEnv("DEMO_VISITOR_PASSWORD", `${VISITOR_PASSWORD}-trocada`);
    const wrong = await signInAsVisitorAction();
    expect(everythingVisible(wrong)).not.toContain(VISITOR_PASSWORD);
    expect(everythingVisible(wrong)).not.toContain(
      `${VISITOR_PASSWORD}-trocada`,
    );
    expect(consoleError).toHaveBeenCalled();
  });

  it("o signInEmail não recebe o cookie da requisição: só o IP e o navegador", async () => {
    demoOn();
    await createVisitor();
    mocks.requestHeaders.current = new Headers({
      "x-forwarded-for": VISITOR_IP,
      "user-agent": "NavegadorDeTeste/1.0",
      cookie: "better-auth.session_token=de-outra-pessoa.assinatura",
      origin: "https://outro.example.test",
    });
    const spy = vi.spyOn(auth.api, "signInEmail");

    await signInAsVisitorAction();

    const sent = spy.mock.calls[0]?.[0]?.headers;
    if (!(sent instanceof Headers)) throw new Error("sem cabeçalhos enviados");
    expect(sent.has("cookie")).toBe(false);
    expect(sent.has("origin")).toBe(false);
    expect(sent.get("x-forwarded-for")).toBe(VISITOR_IP);
    expect(sent.get("user-agent")).toBe("NavegadorDeTeste/1.0");
  });
});

describe("signInAsVisitorAction: falhas dão sempre a mesma mensagem genérica", () => {
  async function expectUnavailable(code?: "FORBIDDEN" | "INTERNAL") {
    const result = await signInAsVisitorAction();
    expect(result).toMatchObject({
      ok: false,
      message: VISITOR_UNAVAILABLE_MESSAGE,
      ...(code ? { code } : {}),
    });
    // Sem campo extra: nada além de ok, código e mensagem.
    expect(Object.keys(result).sort()).toEqual(["code", "message", "ok"]);
    expect(setCookieLines()).toEqual([]);
    return result;
  }

  it("a mensagem é a do contrato", () => {
    expect(VISITOR_UNAVAILABLE_MESSAGE).toBe(
      "O acesso de visitante está indisponível agora.",
    );
  });

  it("senha ausente no ambiente (não definida ou vazia): falha, não cria sessão e registra o problema", async () => {
    await createVisitor();
    for (const password of [undefined, ""]) {
      demoOn({ password });
      const spy = vi.spyOn(auth.api, "signInEmail");

      await expectUnavailable("INTERNAL");

      expect(spy).not.toHaveBeenCalled();
      spy.mockRestore();
    }
    expect(await db.select().from(session)).toHaveLength(0);
    expect(consoleError).toHaveBeenCalled();
  });

  it("conta do visitante inexistente: falha, sem cookie e sem sessão", async () => {
    demoOn();

    await expectUnavailable("INTERNAL");

    expect(await db.select().from(session)).toHaveLength(0);
  });

  it("conta do visitante desativada: falha, sem cookie e sem sessão", async () => {
    demoOn();
    await createVisitor({ deactivatedAt: new Date() });

    await expectUnavailable("INTERNAL");

    expect(await db.select().from(session)).toHaveLength(0);
  });

  it("senha do ambiente diferente da da conta: falha, sem cookie", async () => {
    demoOn({ password: "senha-que-nao-confere-123" });
    await createVisitor();

    await expectUnavailable("INTERNAL");

    expect(await db.select().from(session)).toHaveLength(0);
  });

  it("resposta do Better Auth sem cookie de sessão não vira login", async () => {
    demoOn();
    vi.spyOn(auth.api, "signInEmail").mockResolvedValue({
      headers: new Headers(),
      response: {} as never,
    } as never);

    await expectUnavailable("INTERNAL");
  });

  it("erro do banco no limite de tentativas: falha genérica, sem sessão", async () => {
    demoOn();
    await createVisitor();
    mocks.database.current = {
      insert: () => {
        throw new Error("falha de conexão com o banco");
      },
    };
    try {
      const result = await expectUnavailable("INTERNAL");
      expect(JSON.stringify(result)).not.toContain("conexão");
    } finally {
      mocks.database.current = db;
    }
    expect(await db.select().from(session)).toHaveLength(0);
  });
});

describe("signInAsVisitorAction: limite de 10 tentativas por minuto por IP", () => {
  function fakeSignIn() {
    return vi.spyOn(auth.api, "signInEmail").mockResolvedValue({
      headers: new Headers([
        ["set-cookie", "better-auth.session_token=abc.def; Path=/; HttpOnly"],
      ]),
      response: {} as never,
    } as never);
  }

  it("a 11ª tentativa no mesmo minuto é recusada sem chegar ao Better Auth", async () => {
    demoOn();
    const spy = fakeSignIn();

    const results = [];
    for (let index = 0; index < 11; index += 1) {
      results.push(await signInAsVisitorAction());
    }

    expect(results.slice(0, 10).every((result) => result.ok)).toBe(true);
    expect(results[10]).toMatchObject({
      ok: false,
      code: "FORBIDDEN",
      message: VISITOR_UNAVAILABLE_MESSAGE,
    });
    expect(spy).toHaveBeenCalledTimes(10);
    const [row] = await db.select().from(rateLimit);
    expect(row).toMatchObject({ key: `demo-visitor|${VISITOR_IP}`, count: 11 });
  });

  it("outro IP segue livre enquanto o primeiro está bloqueado", async () => {
    demoOn();
    fakeSignIn();
    for (let index = 0; index < 11; index += 1) {
      await signInAsVisitorAction();
    }

    mocks.requestHeaders.current = new Headers({
      "x-forwarded-for": "203.0.113.10",
    });

    expect(await signInAsVisitorAction()).toMatchObject({ ok: true });
  });

  it("passado o minuto volta a valer", async () => {
    demoOn();
    fakeSignIn();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-03T12:00:00.000Z"));
    for (let index = 0; index < 11; index += 1) {
      await signInAsVisitorAction();
    }
    expect(await signInAsVisitorAction()).toMatchObject({ ok: false });

    vi.setSystemTime(new Date("2026-12-03T12:01:01.000Z"));

    expect(await signInAsVisitorAction()).toMatchObject({ ok: true });
  });

  it("sem IP confiável todos dividem o mesmo balde (o cabeçalho com vários valores não escolhe a chave)", async () => {
    demoOn();
    fakeSignIn();
    mocks.requestHeaders.current = new Headers({
      "x-forwarded-for": "198.51.100.1, 10.0.0.1",
    });

    await signInAsVisitorAction();

    const [row] = await db.select().from(rateLimit);
    expect(row?.key).toBe("demo-visitor|sem-ip");
  });

  it("a tentativa que falha por senha errada também gasta o limite", async () => {
    demoOn({ password: "senha-que-nao-confere-123" });
    await createVisitor();

    await signInAsVisitorAction();

    const [row] = await db.select().from(rateLimit);
    expect(row).toMatchObject({ count: 1 });
  });
});

describe("signInAsVisitorAction: sem a variável CLOSERY_DEMO", () => {
  it.each([
    ["ausente", undefined],
    ["0", "0"],
    ["vazia", ""],
    ["true", "true"],
  ])("CLOSERY_DEMO %s: recusa e não toca em banco, cabeçalho, cookie nem Better Auth", async (_label, value) => {
    vi.stubEnv("CLOSERY_DEMO", value);
    vi.stubEnv("DEMO_VISITOR_PASSWORD", VISITOR_PASSWORD);
    await createVisitor();
    mocks.touchedDb.mockClear();
    const spy = vi.spyOn(auth.api, "signInEmail");

    const result = await signInAsVisitorAction();

    expect(result).toEqual({
      ok: false,
      code: "FORBIDDEN",
      message: VISITOR_UNAVAILABLE_MESSAGE,
    });
    expect(mocks.touchedDb).not.toHaveBeenCalled();
    expect(mocks.headersRead).not.toHaveBeenCalled();
    expect(mocks.cookiesRead).not.toHaveBeenCalled();
    expect(spy).not.toHaveBeenCalled();
    expect(setCookieLines()).toEqual([]);
    expect(await db.select().from(rateLimit)).toHaveLength(0);
    expect(await db.select().from(session)).toHaveLength(0);
  });
});
