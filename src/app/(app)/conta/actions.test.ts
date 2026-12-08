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
  type MockInstance,
  vi,
} from "vitest";

import { session } from "@/db/schema/auth";
import {
  INTERNAL_ERROR_MESSAGE,
  INVALID_INPUT_MESSAGE,
} from "@/features/admin/result";
import { DEMO_EMAIL_DOMAIN } from "@/features/demo/constants";
import {
  CURRENT_SESSION_MESSAGE,
  PROTECTED_SESSIONS_MESSAGE,
  SESSION_NOT_FOUND_MESSAGE,
} from "@/features/sessions/messages";
import type { Auth } from "@/lib/auth/createAuth";

import { createTestAuth } from "../../../../test/auth";
import { createTestDb, resetDb, type TestDb } from "../../../../test/db";
import { insertSector } from "../../../../test/fixtures";
import {
  createPersonWithPassword,
  hashTestPassword,
  type OpenedSession,
  signInPerson,
  type TestPerson,
} from "../../../../test/openedSessions";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  getSessionId: vi.fn(),
  revalidatePath: vi.fn(),
  headersRead: vi.fn(),
  requestHeaders: { current: undefined as unknown as Headers },
  database: { current: undefined as unknown },
  touchedDb: vi.fn(),
  auth: { current: null as unknown },
}));

vi.mock("@/lib/auth/session", () => ({
  requireUser: mocks.requireUser,
  getSessionId: mocks.getSessionId,
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("next/headers", () => ({
  headers: async () => {
    mocks.headersRead();
    return mocks.requestHeaders.current;
  },
}));
vi.mock("@/db", () => ({
  get db() {
    mocks.touchedDb();
    return mocks.database.current;
  },
}));
vi.mock("@/lib/auth", () => ({
  get auth() {
    return mocks.auth.current;
  },
}));

import { revokeOtherSessionsAction, revokeSessionAction } from "./actions";

const REDIRECT_TO_LOGIN = Object.assign(new Error("NEXT_REDIRECT"), {
  digest: "NEXT_REDIRECT;replace;/entrar;307;",
});
const WINDOWS =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";

let client: PGlite;
let db: TestDb;
let auth: Auth;
let sectorId: string;
let passwordHash: string;
let consoleError: MockInstance;

beforeAll(async () => {
  ({ client, db } = await createTestDb());
  auth = createTestAuth(db);
  passwordHash = await hashTestPassword(auth);
  mocks.database.current = db;
  mocks.auth.current = auth;
});

afterAll(async () => {
  await client.close();
});

beforeEach(async () => {
  await resetDb(client);
  sectorId = (await insertSector(db, "ULD")).id;
  for (const mock of [
    mocks.requireUser,
    mocks.getSessionId,
    mocks.revalidatePath,
    mocks.headersRead,
    mocks.touchedDb,
  ]) {
    mock.mockReset();
  }
  consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

let accounts = 0;
async function createPerson(email?: string): Promise<TestPerson> {
  return createPersonWithPassword(db, {
    sectorId,
    email: email ?? `pessoa${++accounts}@example.test`,
    passwordHash,
  });
}

// Quem pede: a pessoa logada com a sessão `current` (o portão, o id da sessão e o cookie vêm dela).
function requestFrom(person: TestPerson, current: OpenedSession): void {
  mocks.requireUser.mockResolvedValue(person.authz);
  mocks.getSessionId.mockResolvedValue(current.id);
  mocks.requestHeaders.current = new Headers({ cookie: current.cookie });
}

async function sessionIds(userId: string): Promise<string[]> {
  const rows = await db
    .select({ id: session.id })
    .from(session)
    .where(eq(session.userId, userId));
  return rows.map((row) => row.id).sort();
}

// Ana com o aparelho em uso e um celular, e Bruno com o dele.
async function world() {
  const ana = await createPerson();
  const bruno = await createPerson();
  const current = await signInPerson(auth, ana, WINDOWS);
  const phone = await signInPerson(auth, ana, IPHONE);
  const brunos = await signInPerson(auth, bruno, WINDOWS);
  requestFrom(ana, current);
  return { ana, bruno, current, phone, brunos };
}

describe("o portão das duas actions", () => {
  it("sem sessão (o requireUser redireciona): o erro sobe e nada é lido, tocado, revogado nem revalidado", async () => {
    const { ana, phone, current } = await world();
    mocks.requireUser.mockRejectedValue(REDIRECT_TO_LOGIN);
    const revoke = vi.spyOn(auth.api, "revokeSession");
    const revokeOthers = vi.spyOn(auth.api, "revokeOtherSessions");
    mocks.touchedDb.mockClear();

    await expect(revokeSessionAction({ sessionId: phone.id })).rejects.toBe(
      REDIRECT_TO_LOGIN,
    );
    await expect(revokeOtherSessionsAction()).rejects.toBe(REDIRECT_TO_LOGIN);

    expect(mocks.getSessionId).not.toHaveBeenCalled();
    expect(mocks.headersRead).not.toHaveBeenCalled();
    expect(mocks.touchedDb).not.toHaveBeenCalled();
    expect(revoke).not.toHaveBeenCalled();
    expect(revokeOthers).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
    expect(await sessionIds(ana.id)).toEqual([current.id, phone.id].sort());
  });

  it("usa o portão completo do requireUser (sem as opções que dispensam o primeiro acesso)", async () => {
    const { phone } = await world();

    await revokeSessionAction({ sessionId: phone.id });
    await revokeOtherSessionsAction();

    expect(mocks.requireUser).toHaveBeenCalledTimes(2);
    for (const call of mocks.requireUser.mock.calls) {
      expect(call).toEqual([]);
    }
  });
});

describe("revokeSessionAction: entrada inválida", () => {
  it.each([
    ["nada (undefined)", undefined],
    ["nulo", null],
    ["texto", "abc"],
    ["número", 42],
    ["lista", ["abc"]],
    ["objeto sem o campo", {}],
    ["id vazio", { sessionId: "" }],
    ["id só de espaços", { sessionId: "   " }],
    ["id numérico", { sessionId: 42 }],
    ["id objeto", { sessionId: { id: "abc" } }],
    ["id gigante", { sessionId: "a".repeat(5000) }],
  ])("%s: INVALID_INPUT, sem tocar no banco nem na biblioteca", async (_name, input) => {
    const { ana, phone, current } = await world();
    const revoke = vi.spyOn(auth.api, "revokeSession");
    mocks.touchedDb.mockClear();

    const result = await revokeSessionAction(input);

    expect(result).toMatchObject({ ok: false, code: "INVALID_INPUT" });
    // A mensagem é a do projeto em português, nunca o texto padrão (em inglês) do Zod.
    expect(result).toMatchObject({ message: INVALID_INPUT_MESSAGE });
    expect(mocks.touchedDb).not.toHaveBeenCalled();
    expect(revoke).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
    expect(await sessionIds(ana.id)).toEqual([current.id, phone.id].sort());
  });
});

describe("revokeSessionAction: os caminhos", () => {
  it("ok: encerra a sessão pedida, mantém a atual e a de outra pessoa, e revalida o grupo (app)", async () => {
    const { ana, bruno, current, phone, brunos } = await world();

    const result = await revokeSessionAction({ sessionId: phone.id });

    expect(result).toEqual({ ok: true });
    expect(await sessionIds(ana.id)).toEqual([current.id]);
    expect(await sessionIds(bruno.id)).toEqual([brunos.id]);
    expect(mocks.revalidatePath).toHaveBeenCalledTimes(1);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/(app)", "layout");
  });

  it("o id vem com espaços nas pontas e mesmo assim acha a sessão", async () => {
    const { ana, current, phone } = await world();

    const result = await revokeSessionAction({ sessionId: `  ${phone.id}  ` });

    expect(result).toEqual({ ok: true });
    expect(await sessionIds(ana.id)).toEqual([current.id]);
  });

  it("a biblioteca recebe o cookie da requisição (é por ele que sabe quem pede)", async () => {
    const { phone } = await world();
    const revoke = vi.spyOn(auth.api, "revokeSession");

    await revokeSessionAction({ sessionId: phone.id });

    expect(revoke.mock.calls[0]?.[0]?.headers).toBe(
      mocks.requestHeaders.current,
    );
  });

  it("id de sessão de OUTRA pessoa: NOT_FOUND, a dela continua e nada é revalidado (campos a mais na entrada não mudam isso)", async () => {
    const { ana, bruno, current, phone, brunos } = await world();

    const result = await revokeSessionAction({
      sessionId: brunos.id,
      userId: bruno.id,
      token: brunos.token,
    });

    expect(result).toEqual({
      ok: false,
      code: "NOT_FOUND",
      message: SESSION_NOT_FOUND_MESSAGE,
    });
    expect(await sessionIds(bruno.id)).toEqual([brunos.id]);
    expect(await sessionIds(ana.id)).toEqual([current.id, phone.id].sort());
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("id que não existe: NOT_FOUND, sem revalidar", async () => {
    await world();

    expect(
      await revokeSessionAction({ sessionId: "nao-existe" }),
    ).toMatchObject({
      ok: false,
      code: "NOT_FOUND",
    });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("a sessão atual (o id vem do servidor, não da entrada): FORBIDDEN, nada some, sem revalidar", async () => {
    const { ana, current, phone } = await world();

    const result = await revokeSessionAction({ sessionId: current.id });

    expect(result).toEqual({
      ok: false,
      code: "FORBIDDEN",
      message: CURRENT_SESSION_MESSAGE,
    });
    expect(await sessionIds(ana.id)).toEqual([current.id, phone.id].sort());
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("o servidor não soube dizer qual é a sessão atual (getSessionId nulo): FORBIDDEN, nada some", async () => {
    const { ana, current, phone } = await world();
    mocks.getSessionId.mockResolvedValue(null);

    const result = await revokeSessionAction({ sessionId: phone.id });

    expect(result).toMatchObject({ ok: false, code: "FORBIDDEN" });
    expect(await sessionIds(ana.id)).toEqual([current.id, phone.id].sort());
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("a conta protegida da demonstração: FORBIDDEN com a mensagem da demonstração, nada some", async () => {
    const visitor = await createPerson(`visitante@${DEMO_EMAIL_DOMAIN}`);
    const current = await signInPerson(auth, visitor, WINDOWS);
    const other = await signInPerson(auth, visitor, IPHONE);
    requestFrom(visitor, current);
    vi.stubEnv("CLOSERY_DEMO", "1");

    const result = await revokeSessionAction({ sessionId: other.id });

    expect(result).toEqual({
      ok: false,
      code: "FORBIDDEN",
      message: PROTECTED_SESSIONS_MESSAGE,
    });
    expect(await sessionIds(visitor.id)).toEqual([current.id, other.id].sort());
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("falha inesperada da biblioteca: INTERNAL com o texto fixo, sem vazar o erro, sem revalidar", async () => {
    const { ana, current, phone } = await world();
    vi.spyOn(auth.api, "revokeSession").mockRejectedValue(
      new Error("Failed query: delete from session where token = 'SEGREDO'"),
    );

    const result = await revokeSessionAction({ sessionId: phone.id });

    expect(result).toEqual({
      ok: false,
      code: "INTERNAL",
      message: INTERNAL_ERROR_MESSAGE,
    });
    expect(JSON.stringify(result)).not.toContain("SEGREDO");
    expect(consoleError).toHaveBeenCalled();
    expect(consoleError.mock.calls.flat().map(String).join("\n")).not.toContain(
      "SEGREDO",
    );
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
    expect(await sessionIds(ana.id)).toEqual([current.id, phone.id].sort());
  });
});

describe("revokeOtherSessionsAction: os caminhos", () => {
  it("ok: encerra as outras da própria pessoa, devolve quantas eram e revalida", async () => {
    const { ana, bruno, current, brunos } = await world();
    await signInPerson(auth, ana, IPHONE);

    const result = await revokeOtherSessionsAction();

    expect(result).toEqual({ ok: true, count: 2 });
    expect(await sessionIds(ana.id)).toEqual([current.id]);
    expect(await sessionIds(bruno.id)).toEqual([brunos.id]);
    expect(mocks.revalidatePath).toHaveBeenCalledTimes(1);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/(app)", "layout");
  });

  it("não havia outras: ok com count 0, e a biblioteca nem é chamada", async () => {
    const { ana, current, phone } = await world();
    await revokeSessionAction({ sessionId: phone.id });
    mocks.revalidatePath.mockClear();
    const revokeOthers = vi.spyOn(auth.api, "revokeOtherSessions");

    const result = await revokeOtherSessionsAction();

    expect(result).toEqual({ ok: true, count: 0 });
    expect(revokeOthers).not.toHaveBeenCalled();
    expect(await sessionIds(ana.id)).toEqual([current.id]);
  });

  it("o servidor não soube dizer qual é a sessão atual: FORBIDDEN, nada some, sem revalidar", async () => {
    const { ana, current, phone } = await world();
    mocks.getSessionId.mockResolvedValue(null);

    const result = await revokeOtherSessionsAction();

    expect(result).toMatchObject({ ok: false, code: "FORBIDDEN" });
    expect(await sessionIds(ana.id)).toEqual([current.id, phone.id].sort());
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("a conta protegida da demonstração: FORBIDDEN, nada some, sem revalidar", async () => {
    const visitor = await createPerson(`visitante@${DEMO_EMAIL_DOMAIN}`);
    const current = await signInPerson(auth, visitor, WINDOWS);
    const other = await signInPerson(auth, visitor, IPHONE);
    requestFrom(visitor, current);
    vi.stubEnv("CLOSERY_DEMO", "1");

    const result = await revokeOtherSessionsAction();

    expect(result).toEqual({
      ok: false,
      code: "FORBIDDEN",
      message: PROTECTED_SESSIONS_MESSAGE,
    });
    expect(await sessionIds(visitor.id)).toEqual([current.id, other.id].sort());
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("falha inesperada da biblioteca: INTERNAL com o texto fixo, sem revalidar", async () => {
    const { ana, current, phone } = await world();
    vi.spyOn(auth.api, "revokeOtherSessions").mockRejectedValue(
      new Error("conexão caiu: postgres://usuario:SEGREDO@host/db"),
    );

    const result = await revokeOtherSessionsAction();

    expect(result).toEqual({
      ok: false,
      code: "INTERNAL",
      message: INTERNAL_ERROR_MESSAGE,
    });
    expect(JSON.stringify(result)).not.toContain("SEGREDO");
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
    expect(await sessionIds(ana.id)).toEqual([current.id, phone.id].sort());
  });
});
