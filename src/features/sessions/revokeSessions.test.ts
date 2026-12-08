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

import { session } from "@/db/schema/auth";
import { DEMO_EMAIL_DOMAIN } from "@/features/demo/constants";
import type { Auth } from "@/lib/auth/createAuth";

import { createTestAuth } from "../../../test/auth";
import { createTestDb, resetDb, type TestDb } from "../../../test/db";
import { insertSector } from "../../../test/fixtures";
import {
  createPersonWithPassword,
  hashTestPassword,
  type OpenedSession,
  signInPerson,
  type TestPerson,
} from "../../../test/openedSessions";
import {
  CURRENT_SESSION_MESSAGE,
  PROTECTED_SESSIONS_MESSAGE,
  SESSION_NOT_FOUND_MESSAGE,
} from "./messages";
import {
  type RevokeSessionsDeps,
  revokeOtherSessions,
  revokeOwnSession,
} from "./revokeSessions";

// Os testes abrem sessões de verdade (login pelo Better Auth) e revogam pelo Better Auth de verdade: é o que
// guarda contra uma versão nova da biblioteca mudar o comportamento (ex.: o `revokeSession` que não apaga o
// token de outra pessoa mas responde `status: true`).
const DAY = 24 * 60 * 60 * 1000;
const CHROME_WINDOWS =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const SAFARI_IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";

let client: PGlite;
let db: TestDb;
let auth: Auth;
let sectorId: string;
let passwordHash: string;

beforeAll(async () => {
  ({ client, db } = await createTestDb());
  auth = createTestAuth(db);
  // O hash é caro: calcula uma vez e reaproveita nas contas de todos os testes.
  passwordHash = await hashTestPassword(auth);
});

afterAll(async () => {
  await client.close();
});

beforeEach(async () => {
  await resetDb(client);
  sectorId = (await insertSector(db, "ULD")).id;
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

let accounts = 0;
async function createPerson(
  email: string = `pessoa${++accounts}@example.test`,
): Promise<TestPerson> {
  return createPersonWithPassword(db, { sectorId, email, passwordHash });
}

async function signIn(
  person: TestPerson,
  userAgent: string = CHROME_WINDOWS,
): Promise<OpenedSession> {
  return signInPerson(auth, person, userAgent);
}

// Quem pede é a pessoa com o cookie da sessão atual dela.
function depsOf(
  person: TestPerson,
  current: OpenedSession | null,
  extra: Partial<RevokeSessionsDeps> = {},
): RevokeSessionsDeps {
  return {
    db,
    auth,
    headers: new Headers({ cookie: current?.cookie ?? "" }),
    actor: person.authz,
    currentSessionId: current?.id ?? null,
    now: new Date(),
    ...extra,
  };
}

async function sessionIds(userId: string): Promise<string[]> {
  const rows = await db
    .select({ id: session.id })
    .from(session)
    .where(eq(session.userId, userId));
  return rows.map((row) => row.id).sort();
}

function sorted(...ids: string[]): string[] {
  return ids.sort();
}

// A pessoa continua logada com aquele cookie?
async function stillSignedIn(opened: OpenedSession): Promise<boolean> {
  const found = await auth.api.getSession({
    headers: new Headers({ cookie: opened.cookie }),
    query: { disableRefresh: true },
  });
  return found?.session.id === opened.id;
}

// Uma sessão que o Better Auth já considera vencida (a linha continua no banco até alguém a limpar).
async function insertExpiredSession(userId: string): Promise<string> {
  const id = `vencida-${userId}`;
  const past = new Date(Date.now() - DAY);
  await db.insert(session).values({
    id,
    token: `token-${id}`,
    userId,
    expiresAt: past,
    updatedAt: new Date(past.getTime() - DAY),
  });
  return id;
}

describe("revokeOwnSession: uma sessão da própria pessoa", () => {
  it("apaga só a escolhida: a atual e a de outra pessoa continuam", async () => {
    const ana = await createPerson();
    const bruno = await createPerson();
    const current = await signIn(ana);
    const phone = await signIn(ana, SAFARI_IPHONE);
    const brunos = await signIn(bruno);

    const result = await revokeOwnSession(depsOf(ana, current), {
      sessionId: phone.id,
    });

    expect(result).toEqual({ ok: true });
    expect(await sessionIds(ana.id)).toEqual([current.id]);
    expect(await sessionIds(bruno.id)).toEqual([brunos.id]);
    expect(await stillSignedIn(current)).toBe(true);
    expect(await stillSignedIn(brunos)).toBe(true);
    // O cookie da sessão encerrada não abre mais nada (o aparelho é deslogado na próxima requisição).
    expect(await stillSignedIn(phone)).toBe(false);
  });

  it("passa à biblioteca o token da sessão escolhida (lido do banco, nunca da entrada) e os cabeçalhos da requisição", async () => {
    const ana = await createPerson();
    const current = await signIn(ana);
    const phone = await signIn(ana, SAFARI_IPHONE);
    const spy = vi.spyOn(auth.api, "revokeSession");
    const deps = depsOf(ana, current);

    await revokeOwnSession(deps, { sessionId: phone.id });

    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0]?.[0]).toMatchObject({
      headers: deps.headers,
      body: { token: phone.token },
    });
  });

  it("sem estender a sessão atual: o pedido não renova `expiresAt` no banco (disableRefresh)", async () => {
    const ana = await createPerson();
    const current = await signIn(ana);
    const phone = await signIn(ana, SAFARI_IPHONE);
    // Uma sessão no meio da vida é a que o Better Auth renovaria ao ler.
    const middle = new Date(Date.now() + 3 * DAY);
    await db
      .update(session)
      .set({ expiresAt: middle, updatedAt: new Date(Date.now() - 2 * DAY) })
      .where(eq(session.id, current.id));
    const before = (
      await db.select().from(session).where(eq(session.id, current.id))
    )[0];

    await revokeOwnSession(depsOf(ana, current), { sessionId: phone.id });

    const after = (
      await db.select().from(session).where(eq(session.id, current.id))
    )[0];
    expect(after?.expiresAt).toEqual(before?.expiresAt);
    expect(after?.updatedAt).toEqual(before?.updatedAt);

    // Controle: sem o `disableRefresh` a mesma sessão SERIA renovada (o teste só vale porque ela estava devida).
    await auth.api.getSession({
      headers: new Headers({ cookie: current.cookie }),
    });
    const renewed = (
      await db.select().from(session).where(eq(session.id, current.id))
    )[0];
    expect(renewed?.expiresAt.getTime()).toBeGreaterThan(middle.getTime());
  });

  it("o id de uma sessão de OUTRA pessoa: NOT_FOUND, a linha dela continua e a biblioteca nem é chamada", async () => {
    const ana = await createPerson();
    const bruno = await createPerson();
    const current = await signIn(ana);
    const brunos = await signIn(bruno);
    const spy = vi.spyOn(auth.api, "revokeSession");

    const result = await revokeOwnSession(depsOf(ana, current), {
      sessionId: brunos.id,
    });

    expect(result).toEqual({
      ok: false,
      code: "NOT_FOUND",
      message: SESSION_NOT_FOUND_MESSAGE,
    });
    expect(spy).not.toHaveBeenCalled();
    expect(await sessionIds(bruno.id)).toEqual([brunos.id]);
    expect(await stillSignedIn(brunos)).toBe(true);
  });

  it("id que não existe, id vencido e id de outra pessoa dão exatamente a mesma resposta", async () => {
    const ana = await createPerson();
    const bruno = await createPerson();
    const current = await signIn(ana);
    const brunos = await signIn(bruno);
    const expired = await insertExpiredSession(ana.id);
    const deps = depsOf(ana, current);

    const answers = [
      await revokeOwnSession(deps, { sessionId: "nao-existe" }),
      await revokeOwnSession(deps, { sessionId: expired }),
      await revokeOwnSession(deps, { sessionId: brunos.id }),
    ];

    for (const answer of answers) {
      expect(answer).toEqual({
        ok: false,
        code: "NOT_FOUND",
        message: SESSION_NOT_FOUND_MESSAGE,
      });
    }
    // A vencida continua na tabela: ninguém a revogou.
    expect(await sessionIds(ana.id)).toEqual(sorted(current.id, expired));
  });

  it("a sessão que vence neste instante já não vale (NOT_FOUND)", async () => {
    const ana = await createPerson();
    const current = await signIn(ana);
    const phone = await signIn(ana, SAFARI_IPHONE);
    const [row] = await db
      .select()
      .from(session)
      .where(eq(session.id, phone.id));
    if (!row) throw new Error("a sessão não foi gravada");

    const result = await revokeOwnSession(
      depsOf(ana, current, { now: row.expiresAt }),
      { sessionId: phone.id },
    );

    expect(result).toMatchObject({ ok: false, code: "NOT_FOUND" });
    expect(await sessionIds(ana.id)).toEqual(sorted(current.id, phone.id));
  });

  it("a sessão atual não se encerra por aqui: FORBIDDEN, nada some e nem o banco nem a biblioteca são tocados", async () => {
    const ana = await createPerson();
    const current = await signIn(ana);
    const phone = await signIn(ana, SAFARI_IPHONE);
    const spy = vi.spyOn(auth.api, "revokeSession");
    const select = vi.spyOn(db, "select");

    const result = await revokeOwnSession(depsOf(ana, current), {
      sessionId: current.id,
    });

    expect(result).toEqual({
      ok: false,
      code: "FORBIDDEN",
      message: CURRENT_SESSION_MESSAGE,
    });
    expect(spy).not.toHaveBeenCalled();
    expect(select).not.toHaveBeenCalled();
    select.mockRestore();
    expect(await sessionIds(ana.id)).toEqual(sorted(current.id, phone.id));
    expect(await stillSignedIn(current)).toBe(true);
  });

  it("sem saber qual é a sessão atual (id nulo): FORBIDDEN, falha fechada, nada some", async () => {
    const ana = await createPerson();
    const current = await signIn(ana);
    const phone = await signIn(ana, SAFARI_IPHONE);
    const spy = vi.spyOn(auth.api, "revokeSession");

    const result = await revokeOwnSession(
      depsOf(ana, current, { currentSessionId: null }),
      { sessionId: phone.id },
    );

    expect(result).toMatchObject({ ok: false, code: "FORBIDDEN" });
    expect(spy).not.toHaveBeenCalled();
    expect(await sessionIds(ana.id)).toEqual(sorted(current.id, phone.id));
  });

  it("um erro da biblioteca sobe (a action o transforma em INTERNAL) e nada é dado como encerrado", async () => {
    const ana = await createPerson();
    const current = await signIn(ana);
    const phone = await signIn(ana, SAFARI_IPHONE);
    vi.spyOn(auth.api, "revokeSession").mockRejectedValue(new Error("falhou"));

    await expect(
      revokeOwnSession(depsOf(ana, current), { sessionId: phone.id }),
    ).rejects.toThrow("falhou");
  });
});

describe("revokeOwnSession: a demonstração", () => {
  it("a conta protegida (domínio reservado, com a demonstração ligada): FORBIDDEN e nada some", async () => {
    const visitor = await createPerson(`visitante@${DEMO_EMAIL_DOMAIN}`);
    const current = await signIn(visitor);
    const other = await signIn(visitor, SAFARI_IPHONE);
    vi.stubEnv("CLOSERY_DEMO", "1");
    const spy = vi.spyOn(auth.api, "revokeSession");
    const select = vi.spyOn(db, "select");

    const result = await revokeOwnSession(depsOf(visitor, current), {
      sessionId: other.id,
    });

    expect(result).toEqual({
      ok: false,
      code: "FORBIDDEN",
      message: PROTECTED_SESSIONS_MESSAGE,
    });
    expect(spy).not.toHaveBeenCalled();
    expect(select).not.toHaveBeenCalled();
    select.mockRestore();
    expect(await sessionIds(visitor.id)).toEqual(sorted(current.id, other.id));
  });

  it("a mesma conta, sem a variável da demonstração, revoga normalmente (é a variável que protege)", async () => {
    const visitor = await createPerson(`visitante@${DEMO_EMAIL_DOMAIN}`);
    const current = await signIn(visitor);
    const other = await signIn(visitor, SAFARI_IPHONE);

    const result = await revokeOwnSession(depsOf(visitor, current), {
      sessionId: other.id,
    });

    expect(result).toEqual({ ok: true });
    expect(await sessionIds(visitor.id)).toEqual([current.id]);
  });

  it("na demonstração, quem se cadastrou (e-mail fora do domínio reservado) revoga normalmente", async () => {
    const guest = await createPerson("quem.entrou@example.test");
    const current = await signIn(guest);
    const other = await signIn(guest, SAFARI_IPHONE);
    vi.stubEnv("CLOSERY_DEMO", "1");

    const result = await revokeOwnSession(depsOf(guest, current), {
      sessionId: other.id,
    });

    expect(result).toEqual({ ok: true });
    expect(await sessionIds(guest.id)).toEqual([current.id]);
  });
});

describe("revokeOtherSessions: todas as outras da própria pessoa", () => {
  it("com VÁRIAS: devolve quantas eram, só a atual sobra e as sessões de outra pessoa ficam intactas", async () => {
    const ana = await createPerson();
    const bruno = await createPerson();
    const current = await signIn(ana);
    const others = [
      await signIn(ana, SAFARI_IPHONE),
      await signIn(ana),
      await signIn(ana, SAFARI_IPHONE),
    ];
    const brunos = [await signIn(bruno), await signIn(bruno, SAFARI_IPHONE)];

    const result = await revokeOtherSessions(depsOf(ana, current));

    expect(result).toEqual({ ok: true, count: 3 });
    expect(await sessionIds(ana.id)).toEqual([current.id]);
    expect(await sessionIds(bruno.id)).toEqual(
      sorted(...brunos.map((opened) => opened.id)),
    );
    expect(await stillSignedIn(current)).toBe(true);
    for (const opened of others)
      expect(await stillSignedIn(opened)).toBe(false);
    for (const opened of brunos) expect(await stillSignedIn(opened)).toBe(true);
  });

  it("com UMA: count 1", async () => {
    const ana = await createPerson();
    const current = await signIn(ana);
    await signIn(ana, SAFARI_IPHONE);

    expect(await revokeOtherSessions(depsOf(ana, current))).toEqual({
      ok: true,
      count: 1,
    });
    expect(await sessionIds(ana.id)).toEqual([current.id]);
  });

  it("com ZERO: ok com count 0, a biblioteca nem é chamada e a atual segue valendo", async () => {
    const ana = await createPerson();
    const bruno = await createPerson();
    const current = await signIn(ana);
    const brunos = await signIn(bruno);
    const spy = vi.spyOn(auth.api, "revokeOtherSessions");

    const result = await revokeOtherSessions(depsOf(ana, current));

    expect(result).toEqual({ ok: true, count: 0 });
    expect(spy).not.toHaveBeenCalled();
    expect(await sessionIds(ana.id)).toEqual([current.id]);
    expect(await stillSignedIn(current)).toBe(true);
    expect(await stillSignedIn(brunos)).toBe(true);
  });

  it("não conta as já vencidas: elas não são 'sessões abertas'", async () => {
    const ana = await createPerson();
    const current = await signIn(ana);
    const phone = await signIn(ana, SAFARI_IPHONE);
    await insertExpiredSession(ana.id);

    const result = await revokeOtherSessions(depsOf(ana, current));

    expect(result).toEqual({ ok: true, count: 1 });
    expect(await stillSignedIn(phone)).toBe(false);
    expect(await stillSignedIn(current)).toBe(true);
  });

  it("só as vencidas como 'outras': count 0 e a biblioteca não é chamada", async () => {
    const ana = await createPerson();
    const current = await signIn(ana);
    await insertExpiredSession(ana.id);
    const spy = vi.spyOn(auth.api, "revokeOtherSessions");

    expect(await revokeOtherSessions(depsOf(ana, current))).toEqual({
      ok: true,
      count: 0,
    });
    expect(spy).not.toHaveBeenCalled();
  });

  it("repetir logo depois é seguro: a segunda vez encontra zero", async () => {
    const ana = await createPerson();
    const current = await signIn(ana);
    await signIn(ana, SAFARI_IPHONE);
    const deps = depsOf(ana, current);

    expect(await revokeOtherSessions(deps)).toEqual({ ok: true, count: 1 });
    expect(await revokeOtherSessions(deps)).toEqual({ ok: true, count: 0 });
  });

  it("sem estender a sessão atual: o pedido não renova `expiresAt` no banco (disableRefresh)", async () => {
    const ana = await createPerson();
    const current = await signIn(ana);
    await signIn(ana, SAFARI_IPHONE);
    const middle = new Date(Date.now() + 3 * DAY);
    await db
      .update(session)
      .set({ expiresAt: middle, updatedAt: new Date(Date.now() - 2 * DAY) })
      .where(eq(session.id, current.id));

    await revokeOtherSessions(depsOf(ana, current));

    const [after] = await db
      .select()
      .from(session)
      .where(eq(session.id, current.id));
    expect(after?.expiresAt).toEqual(middle);
  });

  it("sem saber qual é a sessão atual (id nulo): FORBIDDEN, falha fechada, nada some", async () => {
    const ana = await createPerson();
    const current = await signIn(ana);
    const phone = await signIn(ana, SAFARI_IPHONE);
    const spy = vi.spyOn(auth.api, "revokeOtherSessions");

    const result = await revokeOtherSessions(
      depsOf(ana, current, { currentSessionId: null }),
    );

    expect(result).toMatchObject({ ok: false, code: "FORBIDDEN" });
    expect(spy).not.toHaveBeenCalled();
    expect(await sessionIds(ana.id)).toEqual(sorted(current.id, phone.id));
  });

  it("um erro da biblioteca sobe (a action o transforma em INTERNAL)", async () => {
    const ana = await createPerson();
    const current = await signIn(ana);
    await signIn(ana, SAFARI_IPHONE);
    vi.spyOn(auth.api, "revokeOtherSessions").mockRejectedValue(
      new Error("falhou"),
    );

    await expect(revokeOtherSessions(depsOf(ana, current))).rejects.toThrow(
      "falhou",
    );
  });
});

describe("revokeOtherSessions: a demonstração", () => {
  it("a conta protegida: FORBIDDEN, nada some e nem o banco nem a biblioteca são tocados", async () => {
    const visitor = await createPerson(`visitante@${DEMO_EMAIL_DOMAIN}`);
    const current = await signIn(visitor);
    const other = await signIn(visitor, SAFARI_IPHONE);
    vi.stubEnv("CLOSERY_DEMO", "1");
    const spy = vi.spyOn(auth.api, "revokeOtherSessions");
    const select = vi.spyOn(db, "select");

    const result = await revokeOtherSessions(depsOf(visitor, current));

    expect(result).toEqual({
      ok: false,
      code: "FORBIDDEN",
      message: PROTECTED_SESSIONS_MESSAGE,
    });
    expect(spy).not.toHaveBeenCalled();
    expect(select).not.toHaveBeenCalled();
    select.mockRestore();
    expect(await sessionIds(visitor.id)).toEqual(sorted(current.id, other.id));
  });

  it("na demonstração, quem se cadastrou (e-mail fora do domínio reservado) encerra as outras normalmente", async () => {
    const guest = await createPerson("quem.entrou@example.test");
    const current = await signIn(guest);
    await signIn(guest, SAFARI_IPHONE);
    vi.stubEnv("CLOSERY_DEMO", "1");

    expect(await revokeOtherSessions(depsOf(guest, current))).toEqual({
      ok: true,
      count: 1,
    });
  });
});
