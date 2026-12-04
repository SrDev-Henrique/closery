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

import { operationSettings, user } from "@/db/schema";
import { DEMO_TOUR_COOKIE } from "@/features/demo/constants";

import {
  createTestAuth,
  sessionCookieOf,
  signUpWithInvite,
} from "../../../test/auth";
import { createTestDb, resetDb, type TestDb } from "../../../test/db";
import { insertInvite, insertSector } from "../../../test/fixtures";
import type { Auth } from "./createAuth";

// O tour da demonstração no portão de página (`requireUser`/`requireAdmin`) e `getTourState`. O resto do portão
// (primeiro acesso, configuração inicial) é do `session.test.ts`; aqui só o que o modo demo acrescenta, e a prova
// de que sem `CLOSERY_DEMO=1` nada muda.

const holder: {
  auth: Auth | null;
  db: unknown;
  headers: Headers;
  cookies: Map<string, string>;
  cookieReads: number;
} = vi.hoisted(() => ({
  auth: null,
  db: null,
  headers: new Headers(),
  cookies: new Map<string, string>(),
  cookieReads: 0,
}));

vi.mock("@/lib/auth", () => ({
  get auth() {
    return holder.auth;
  },
}));

vi.mock("@/db", () => ({
  get db() {
    return holder.db;
  },
}));

vi.mock("next/headers", () => ({
  headers: async () => holder.headers,
  cookies: async () => {
    holder.cookieReads += 1;
    return {
      get: (name: string) => {
        const value = holder.cookies.get(name);
        return value === undefined ? undefined : { name, value };
      },
    };
  },
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  },
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

const { getAuthz, getSessionId, getTourState, requireAdmin, requireUser } =
  await import("./session");

const PASSWORD = "senha-segura-123";

let client: PGlite;
let db: TestDb;

beforeAll(async () => {
  ({ client, db } = await createTestDb());
  holder.db = db;
  holder.auth = createTestAuth(db);
});

afterAll(async () => {
  await client.close();
});

beforeEach(async () => {
  await resetDb(client);
  holder.headers = new Headers();
  holder.cookies = new Map();
  holder.cookieReads = 0;
  await db.insert(operationSettings).values({ setupCompletedAt: new Date() });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

function demoOn(): void {
  vi.stubEnv("CLOSERY_DEMO", "1");
}

function auth(): Auth {
  if (!holder.auth) throw new Error("auth não montado");
  return holder.auth;
}

// Cadastra pelo portão do convite (a demo ainda está desligada aqui), conclui o perfil e abre uma sessão.
// Devolve o id dessa sessão. `holder.headers` passa a carregar o cookie dela.
async function signUpAndLogin(
  role: "admin" | "operator",
  email: string,
  options: { incompleteProfile?: boolean } = {},
): Promise<string> {
  const sector = role === "operator" ? await insertSector(db) : null;
  const { token } = await insertInvite(db, {
    role,
    sectorId: sector?.id ?? null,
  });
  await signUpWithInvite(auth(), token, {
    name: "Pessoa Teste",
    email,
    password: PASSWORD,
  });
  if (!options.incompleteProfile) {
    await db
      .update(user)
      .set({ profileCompletedAt: new Date() })
      .where(eq(user.email, email));
  }
  return signIn(email);
}

// Abre uma sessão nova da pessoa (login novo = id de sessão novo).
async function signIn(email: string): Promise<string> {
  const { headers } = await auth().api.signInEmail({
    body: { email, password: PASSWORD },
    returnHeaders: true,
  });
  holder.headers = new Headers({ cookie: sessionCookieOf(headers) });
  const session = await auth().api.getSession({ headers: holder.headers });
  if (!session) throw new Error("sem sessão");
  return session.session.id;
}

const TOUR = "NEXT_REDIRECT /configuracao";

describe("sem a variável CLOSERY_DEMO o tour não existe", () => {
  it("administrador sem cookie de tour passa em requireUser e requireAdmin, e o cookie nem é lido", async () => {
    await signUpAndLogin("admin", "admin@example.test");

    await expect(requireUser()).resolves.toMatchObject({ role: "admin" });
    await expect(requireAdmin()).resolves.toMatchObject({ role: "admin" });
    expect(holder.cookieReads).toBe(0);
  });

  it("getTourState diz que não há demo nem pendência", async () => {
    await signUpAndLogin("admin", "admin@example.test");

    await expect(getTourState()).resolves.toEqual({
      demo: false,
      pending: false,
    });
    expect(holder.cookieReads).toBe(0);
  });

  it("valores parecidos com 1 não ligam o modo (só CLOSERY_DEMO=1 exato)", async () => {
    await signUpAndLogin("admin", "admin@example.test");

    for (const value of ["true", "0", "", " 1"]) {
      vi.stubEnv("CLOSERY_DEMO", value);
      await expect(requireUser()).resolves.toMatchObject({ role: "admin" });
      await expect(getTourState()).resolves.toEqual({
        demo: false,
        pending: false,
      });
    }
  });
});

describe("na demonstração: o administrador com o tour pendente vai para /configuracao", () => {
  it("sem o cookie do tour", async () => {
    await signUpAndLogin("admin", "admin@example.test");
    demoOn();

    await expect(requireUser()).rejects.toThrow(TOUR);
    await expect(requireAdmin()).rejects.toThrow(TOUR);
  });

  it("com o cookie de OUTRA sessão (login novo = tour de novo)", async () => {
    const first = await signUpAndLogin("admin", "admin@example.test");
    holder.cookies.set(DEMO_TOUR_COOKIE, first);
    demoOn();
    await expect(requireUser()).resolves.toMatchObject({ role: "admin" });

    const second = await signIn("admin@example.test");
    expect(second).not.toBe(first);

    await expect(requireUser()).rejects.toThrow(TOUR);
  });

  it("com cookie vazio ou lixo", async () => {
    await signUpAndLogin("admin", "admin@example.test");
    demoOn();

    for (const value of ["", "lixo", "  "]) {
      holder.cookies.set(DEMO_TOUR_COOKIE, value);
      await expect(requireUser()).rejects.toThrow(TOUR);
    }
  });

  it("com o cookie desta sessão passa", async () => {
    const sessionId = await signUpAndLogin("admin", "admin@example.test");
    holder.cookies.set(DEMO_TOUR_COOKIE, sessionId);
    demoOn();

    await expect(requireUser()).resolves.toMatchObject({ role: "admin" });
    await expect(requireAdmin()).resolves.toMatchObject({ role: "admin" });
  });

  it("sem sessão continua indo para /entrar, nunca para o tour", async () => {
    demoOn();

    await expect(requireUser()).rejects.toThrow("NEXT_REDIRECT /entrar");
  });

  it("administrador desativado continua indo para /entrar", async () => {
    await signUpAndLogin("admin", "admin@example.test");
    await db.update(user).set({ deactivatedAt: new Date() });
    demoOn();

    await expect(requireUser()).rejects.toThrow("NEXT_REDIRECT /entrar");
  });
});

describe("na demonstração: quem nunca vai ao tour", () => {
  it("o operador, com ou sem cookie, e o cookie nem é lido", async () => {
    await signUpAndLogin("operator", "op@example.test");
    demoOn();

    await expect(requireUser()).resolves.toMatchObject({ role: "operator" });
    expect(holder.cookieReads).toBe(0);
    holder.cookies.set(DEMO_TOUR_COOKIE, "qualquer");
    await expect(requireUser()).resolves.toMatchObject({ role: "operator" });
  });

  it("o operador em /admin segue recebendo o 404 do requireAdmin (o tour não o troca)", async () => {
    await signUpAndLogin("operator", "op@example.test");
    demoOn();

    await expect(requireAdmin()).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("allowIncompleteSetup dispensa o tour (é a opção da própria tela do tour)", async () => {
    await signUpAndLogin("admin", "admin@example.test");
    demoOn();

    await expect(
      requireUser({ allowIncompleteSetup: true }),
    ).resolves.toMatchObject({ role: "admin" });
    await expect(
      requireAdmin({
        allowIncompleteProfile: true,
        allowIncompleteSetup: true,
      }),
    ).resolves.toMatchObject({ role: "admin" });
    // `false` é o mesmo que não passar a opção.
    await expect(requireUser({ allowIncompleteSetup: false })).rejects.toThrow(
      TOUR,
    );
  });

  it("allowPendingTour dispensa o tour (route handler de download)", async () => {
    await signUpAndLogin("admin", "admin@example.test");
    demoOn();

    await expect(
      requireUser({ allowPendingTour: true }),
    ).resolves.toMatchObject({ role: "admin" });
    await expect(requireUser({ allowPendingTour: false })).rejects.toThrow(
      TOUR,
    );
  });

  it("Server Action (cabeçalho next-action) nunca é redirecionada pelo tour", async () => {
    await signUpAndLogin("admin", "admin@example.test");
    holder.headers.set("next-action", "40abc123");
    demoOn();

    await expect(requireUser()).resolves.toMatchObject({ role: "admin" });
    await expect(requireAdmin()).resolves.toMatchObject({ role: "admin" });
  });

  it("a Server Action não perdoa o resto: sem sessão vai para /entrar e o perfil por completar vai para /perfil/configurar", async () => {
    demoOn();
    holder.headers.set("next-action", "40abc123");
    await expect(requireUser()).rejects.toThrow("NEXT_REDIRECT /entrar");

    holder.headers = new Headers();
    await signUpAndLogin("admin", "admin@example.test", {
      incompleteProfile: true,
    });
    holder.headers.set("next-action", "40abc123");
    await expect(requireUser()).rejects.toThrow(
      "NEXT_REDIRECT /perfil/configurar",
    );
  });
});

describe("na demonstração: a ordem dos redirecionamentos", () => {
  it("o Configurar perfil vem ANTES do tour", async () => {
    await signUpAndLogin("admin", "admin@example.test", {
      incompleteProfile: true,
    });
    demoOn();

    await expect(requireUser()).rejects.toThrow(
      "NEXT_REDIRECT /perfil/configurar",
    );
  });

  it("com o perfil por completar e aceito (a tela do perfil, o /bem-vindo), o tour não entra", async () => {
    await signUpAndLogin("admin", "admin@example.test", {
      incompleteProfile: true,
    });
    demoOn();

    await expect(
      requireUser({ allowIncompleteProfile: true }),
    ).resolves.toMatchObject({ profileCompleted: false });
    expect(holder.cookieReads).toBe(0);
  });

  it("concluído o perfil, o tour vem em seguida", async () => {
    await signUpAndLogin("admin", "admin@example.test", {
      incompleteProfile: true,
    });
    demoOn();
    await expect(requireUser()).rejects.toThrow(
      "NEXT_REDIRECT /perfil/configurar",
    );

    await db.update(user).set({ profileCompletedAt: new Date() });

    await expect(requireUser()).rejects.toThrow(TOUR);
  });

  it("a configuração inicial por concluir continua levando a /configuracao (o mesmo destino) e vem antes", async () => {
    await signUpAndLogin("admin", "admin@example.test", {
      incompleteProfile: true,
    });
    await db.delete(operationSettings);
    demoOn();

    await expect(requireUser()).rejects.toThrow(TOUR);
  });
});

describe("getTourState", () => {
  it("administrador com o tour pendente → demo e pending", async () => {
    await signUpAndLogin("admin", "admin@example.test");
    demoOn();

    await expect(getTourState()).resolves.toEqual({
      demo: true,
      pending: true,
    });
  });

  it("depois do cookie desta sessão, deixa de estar pendente", async () => {
    const sessionId = await signUpAndLogin("admin", "admin@example.test");
    demoOn();
    holder.cookies.set(DEMO_TOUR_COOKIE, sessionId);

    await expect(getTourState()).resolves.toEqual({
      demo: true,
      pending: false,
    });
  });

  it("operador nunca tem tour pendente", async () => {
    await signUpAndLogin("operator", "op@example.test");
    demoOn();

    await expect(getTourState()).resolves.toEqual({
      demo: true,
      pending: false,
    });
  });

  it("sem sessão: demo ligada e nada pendente", async () => {
    demoOn();

    await expect(getTourState()).resolves.toEqual({
      demo: true,
      pending: false,
    });
  });

  it("perfil por completar: ainda não é a vez do tour", async () => {
    await signUpAndLogin("admin", "admin@example.test", {
      incompleteProfile: true,
    });
    demoOn();

    await expect(getTourState()).resolves.toEqual({
      demo: true,
      pending: false,
    });
  });

  it("não é afetado por Server Action: a UI pergunta o estado, o redirecionamento é do portão", async () => {
    await signUpAndLogin("admin", "admin@example.test");
    holder.headers.set("next-action", "40abc123");
    demoOn();

    await expect(getTourState()).resolves.toEqual({
      demo: true,
      pending: true,
    });
  });
});

describe("o id da sessão fica fora do Authz", () => {
  it("getSessionId devolve o id da sessão atual e o Authz continua sem ele", async () => {
    const sessionId = await signUpAndLogin("admin", "admin@example.test");

    await expect(getSessionId()).resolves.toBe(sessionId);
    const authz = await getAuthz();
    expect(authz).not.toBeNull();
    expect(JSON.stringify(authz)).not.toContain(sessionId);
    expect(Object.keys(authz ?? {})).not.toContain("sessionId");
  });

  it("sem sessão, nulo", async () => {
    await expect(getSessionId()).resolves.toBeNull();
  });

  it("pessoa desativada não tem id de sessão (o contexto inteiro some)", async () => {
    await signUpAndLogin("admin", "admin@example.test");
    await db.update(user).set({ deactivatedAt: new Date() });

    await expect(getSessionId()).resolves.toBeNull();
  });
});
