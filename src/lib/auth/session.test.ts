import type { PGlite } from "@electric-sql/pglite";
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

import { operationSettings, user } from "@/db/schema";

import {
  createTestAuth,
  sessionCookieOf,
  signUpWithInvite,
} from "../../../test/auth";
import { createTestDb, resetDb, type TestDb } from "../../../test/db";
import { insertInvite, insertSector } from "../../../test/fixtures";
import type { Auth } from "./createAuth";

const holder: { auth: Auth | null; db: unknown; headers: Headers } = vi.hoisted(
  () => ({
    auth: null,
    db: null,
    headers: new Headers(),
  }),
);

vi.mock("@/lib/auth", () => ({
  get auth() {
    return holder.auth;
  },
}));

// O portão lê a configuração inicial do banco (getSetupCompletedAt): é o mesmo PGlite do Better Auth.
vi.mock("@/db", () => ({
  get db() {
    return holder.db;
  },
}));

vi.mock("next/headers", () => ({
  headers: async () => holder.headers,
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  },
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

const { getAuthz, requireAdmin, requireUser } = await import("./session");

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
});

// A configuração inicial da operação (operation_settings, uma linha só): `true` grava a conclusão, `false`
// deixa a data nula e `"absent"` apaga a linha (o banco dos testes, depois do resetDb).
async function setSetup(state: boolean | "absent"): Promise<void> {
  await db.delete(operationSettings);
  if (state === "absent") return;
  await db
    .insert(operationSettings)
    .values({ setupCompletedAt: state ? new Date() : null });
}

// O cadastro por convite deixa o perfil por completar; os testes de portão que não tratam disso
// completam o perfil logo depois do cadastro (`incompleteProfile` mantém o primeiro acesso). A mesma
// ideia para a configuração inicial: o padrão é a operação já configurada (o portão do administrador não
// redireciona); `incompleteSetup` deixa a configuração por concluir (a linha com a data nula).
async function signUpAndLogin(
  role: "admin" | "operator",
  email: string,
  options: { incompleteProfile?: boolean; incompleteSetup?: boolean } = {},
): Promise<{ sectorId: string | null }> {
  const auth = holder.auth;
  if (!auth) throw new Error("auth não montado");
  await setSetup(!options.incompleteSetup);
  const sector = role === "operator" ? await insertSector(db) : null;
  const { token } = await insertInvite(db, {
    role,
    sectorId: sector?.id ?? null,
  });
  await signUpWithInvite(auth, token, {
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
  const { headers } = await auth.api.signInEmail({
    body: { email, password: PASSWORD },
    returnHeaders: true,
  });
  holder.headers = new Headers({ cookie: sessionCookieOf(headers) });
  return { sectorId: sector?.id ?? null };
}

describe("getAuthz", () => {
  it("sem cookie → null", async () => {
    expect(await getAuthz()).toBeNull();
  });

  it("cookie de sessão inventado → null", async () => {
    holder.headers = new Headers({
      cookie: "better-auth.session_token=falso.falso",
    });
    expect(await getAuthz()).toBeNull();
  });

  it("operador logado → Authz com papel e setor", async () => {
    const { sectorId } = await signUpAndLogin("operator", "op@example.com");

    expect(await getAuthz()).toMatchObject({
      email: "op@example.com",
      role: "operator",
      sectorId,
    });
  });

  it("admin logado → Authz sem setor", async () => {
    await signUpAndLogin("admin", "admin@example.com");

    expect(await getAuthz()).toMatchObject({ role: "admin", sectorId: null });
  });

  it("lê a sessão sem renovar: getSession recebe disableRefresh (a renovação é do SessionKeepAlive)", async () => {
    await signUpAndLogin("admin", "admin@example.com");
    const auth = holder.auth;
    if (!auth) throw new Error("auth não montado");
    const spy = vi.spyOn(auth.api, "getSession");

    await getAuthz();

    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({ query: { disableRefresh: true } }),
    );
    spy.mockRestore();
  });

  it("desativar a pessoa vale na próxima leitura, com a sessão ainda aberta", async () => {
    await signUpAndLogin("admin", "admin@example.com");
    expect(await getAuthz()).not.toBeNull();

    await db.update(user).set({ deactivatedAt: new Date() });

    expect(await getAuthz()).toBeNull();
  });

  it("mudar o setor vale na próxima leitura (sem cache de sessão)", async () => {
    await signUpAndLogin("operator", "op@example.com");
    const other = await insertSector(db, "Outro setor");
    await db
      .update(user)
      .set({ sectorId: other.id })
      .where(eq(user.email, "op@example.com"));

    expect(await getAuthz()).toMatchObject({ sectorId: other.id });
  });
});

describe("requireUser", () => {
  it("sem sessão redireciona para /entrar", async () => {
    await expect(requireUser()).rejects.toThrow("NEXT_REDIRECT /entrar");
  });

  it("desativado redireciona para /entrar", async () => {
    await signUpAndLogin("operator", "op@example.com");
    await db.update(user).set({ deactivatedAt: new Date() });

    await expect(requireUser()).rejects.toThrow("NEXT_REDIRECT /entrar");
  });

  it("com sessão devolve o Authz", async () => {
    await signUpAndLogin("operator", "op@example.com");

    await expect(requireUser()).resolves.toMatchObject({ role: "operator" });
  });

  describe("primeiro acesso (perfil por completar)", () => {
    it("o cadastro por convite nasce com o perfil por completar: getAuthz diz profileCompleted false", async () => {
      await signUpAndLogin("operator", "op@example.com", {
        incompleteProfile: true,
      });

      expect(await getAuthz()).toMatchObject({ profileCompleted: false });
    });

    it.each([
      "operator",
      "admin",
    ] as const)("%s com o perfil por completar vai para /perfil/configurar", async (role) => {
      await signUpAndLogin(role, "quem@example.com", {
        incompleteProfile: true,
      });

      await expect(requireUser()).rejects.toThrow(
        "NEXT_REDIRECT /perfil/configurar",
      );
    });

    it("com allowIncompleteProfile devolve o Authz sem redirecionar (a tela de perfil, o /bem-vindo e a action)", async () => {
      await signUpAndLogin("operator", "op@example.com", {
        incompleteProfile: true,
      });

      await expect(
        requireUser({ allowIncompleteProfile: true }),
      ).resolves.toMatchObject({ profileCompleted: false, role: "operator" });
    });

    it("allowIncompleteProfile false é o mesmo que não passar a opção", async () => {
      await signUpAndLogin("operator", "op@example.com", {
        incompleteProfile: true,
      });

      await expect(
        requireUser({ allowIncompleteProfile: false }),
      ).rejects.toThrow("NEXT_REDIRECT /perfil/configurar");
    });

    it("allowIncompleteProfile não perdoa o resto: sem sessão e desativado continuam indo para /entrar", async () => {
      await expect(
        requireUser({ allowIncompleteProfile: true }),
      ).rejects.toThrow("NEXT_REDIRECT /entrar");

      await signUpAndLogin("operator", "op@example.com", {
        incompleteProfile: true,
      });
      await db.update(user).set({ deactivatedAt: new Date() });
      await expect(
        requireUser({ allowIncompleteProfile: true }),
      ).rejects.toThrow("NEXT_REDIRECT /entrar");
    });

    it("concluir o perfil libera o portão na próxima leitura (sem cache de sessão)", async () => {
      await signUpAndLogin("operator", "op@example.com", {
        incompleteProfile: true,
      });
      await expect(requireUser()).rejects.toThrow(
        "NEXT_REDIRECT /perfil/configurar",
      );

      await db.update(user).set({ profileCompletedAt: new Date() });

      await expect(requireUser()).resolves.toMatchObject({
        profileCompleted: true,
      });
    });
  });
});

describe("requireUser: a configuração inicial por concluir", () => {
  it.each([
    ["com a data nula", false],
    ["com a linha ausente (o banco dos testes, depois do resetDb)", "absent"],
  ] as const)("administrador %s vai para /configuracao", async (_name, state) => {
    await signUpAndLogin("admin", "admin@example.com");
    await setSetup(state);

    await expect(requireUser()).rejects.toThrow("NEXT_REDIRECT /configuracao");
  });

  it("administrador com a configuração concluída passa", async () => {
    await signUpAndLogin("admin", "admin@example.com");

    await expect(requireUser()).resolves.toMatchObject({ role: "admin" });
  });

  it("operador nunca é redirecionado pela configuração, concluída ou não (ela só vale para o administrador)", async () => {
    await signUpAndLogin("operator", "op@example.com");

    for (const state of [false, "absent", true] as const) {
      await setSetup(state);
      await expect(requireUser()).resolves.toMatchObject({ role: "operator" });
    }
  });

  it("allowIncompleteSetup devolve o Authz sem redirecionar (o /bem-vindo, a sidebar e as actions da configuração)", async () => {
    await signUpAndLogin("admin", "admin@example.com", {
      incompleteSetup: true,
    });

    await expect(
      requireUser({ allowIncompleteSetup: true }),
    ).resolves.toMatchObject({ role: "admin" });
  });

  it("allowIncompleteSetup false é o mesmo que não passar a opção", async () => {
    await signUpAndLogin("admin", "admin@example.com", {
      incompleteSetup: true,
    });

    await expect(requireUser({ allowIncompleteSetup: false })).rejects.toThrow(
      "NEXT_REDIRECT /configuracao",
    );
  });

  it("a configuração vem ANTES do perfil: administrador com os dois por concluir vai para /configuracao", async () => {
    await signUpAndLogin("admin", "admin@example.com", {
      incompleteSetup: true,
      incompleteProfile: true,
    });

    await expect(requireUser()).rejects.toThrow("NEXT_REDIRECT /configuracao");
  });

  it("allowIncompleteSetup só suprime o próprio redirecionamento: o perfil por completar ainda leva a /perfil/configurar", async () => {
    await signUpAndLogin("admin", "admin@example.com", {
      incompleteSetup: true,
      incompleteProfile: true,
    });

    await expect(requireUser({ allowIncompleteSetup: true })).rejects.toThrow(
      "NEXT_REDIRECT /perfil/configurar",
    );
  });

  it("allowIncompleteProfile não suprime a configuração: o administrador ainda vai para /configuracao", async () => {
    await signUpAndLogin("admin", "admin@example.com", {
      incompleteSetup: true,
      incompleteProfile: true,
    });

    await expect(requireUser({ allowIncompleteProfile: true })).rejects.toThrow(
      "NEXT_REDIRECT /configuracao",
    );
  });

  it("as duas opções juntas (a tela e as actions da configuração) devolvem o Authz", async () => {
    await signUpAndLogin("admin", "admin@example.com", {
      incompleteSetup: true,
      incompleteProfile: true,
    });

    await expect(
      requireUser({ allowIncompleteProfile: true, allowIncompleteSetup: true }),
    ).resolves.toMatchObject({ role: "admin", profileCompleted: false });
  });

  it("configuração concluída e perfil por completar: o administrador vai para /perfil/configurar", async () => {
    await signUpAndLogin("admin", "admin@example.com", {
      incompleteProfile: true,
    });

    await expect(requireUser()).rejects.toThrow(
      "NEXT_REDIRECT /perfil/configurar",
    );
  });

  it("a opção não perdoa o resto: sem sessão e desativado continuam indo para /entrar", async () => {
    await setSetup(false);
    await expect(requireUser()).rejects.toThrow("NEXT_REDIRECT /entrar");
    await expect(requireUser({ allowIncompleteSetup: true })).rejects.toThrow(
      "NEXT_REDIRECT /entrar",
    );

    await signUpAndLogin("admin", "admin@example.com", {
      incompleteSetup: true,
    });
    await db.update(user).set({ deactivatedAt: new Date() });
    await expect(requireUser()).rejects.toThrow("NEXT_REDIRECT /entrar");
    await expect(requireUser({ allowIncompleteSetup: true })).rejects.toThrow(
      "NEXT_REDIRECT /entrar",
    );
  });

  it("concluir a configuração libera o portão na próxima leitura (sem cache entre requisições)", async () => {
    await signUpAndLogin("admin", "admin@example.com", {
      incompleteSetup: true,
    });
    await expect(requireUser()).rejects.toThrow("NEXT_REDIRECT /configuracao");

    await setSetup(true);

    await expect(requireUser()).resolves.toMatchObject({ role: "admin" });
  });
});

describe("requireAdmin", () => {
  it("sem sessão redireciona para /entrar (não 404)", async () => {
    await expect(requireAdmin()).rejects.toThrow("NEXT_REDIRECT /entrar");
  });

  it("operador recebe 404 (notFound)", async () => {
    await signUpAndLogin("operator", "op@example.com");

    await expect(requireAdmin()).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("admin passa", async () => {
    await signUpAndLogin("admin", "admin@example.com");

    await expect(requireAdmin()).resolves.toMatchObject({ role: "admin" });
  });

  it("admin com o perfil por completar também vai para /perfil/configurar (herda o redirecionamento)", async () => {
    await signUpAndLogin("admin", "admin@example.com", {
      incompleteProfile: true,
    });

    await expect(requireAdmin()).rejects.toThrow(
      "NEXT_REDIRECT /perfil/configurar",
    );
  });

  it("operador com o perfil por completar ainda não vê nem o 404: primeiro termina o perfil", async () => {
    await signUpAndLogin("operator", "op@example.com", {
      incompleteProfile: true,
    });

    await expect(requireAdmin()).rejects.toThrow(
      "NEXT_REDIRECT /perfil/configurar",
    );
  });

  it("admin desativado com sessão aberta é barrado", async () => {
    await signUpAndLogin("admin", "admin@example.com");
    await db.update(user).set({ deactivatedAt: new Date() });

    await expect(requireAdmin()).rejects.toThrow("NEXT_REDIRECT /entrar");
  });

  describe("configuração inicial por concluir", () => {
    it("admin vai para /configuracao (herda o redirecionamento)", async () => {
      await signUpAndLogin("admin", "admin@example.com", {
        incompleteSetup: true,
      });

      await expect(requireAdmin()).rejects.toThrow(
        "NEXT_REDIRECT /configuracao",
      );
    });

    it("operador recebe o 404, nunca o redirecionamento da configuração", async () => {
      await signUpAndLogin("operator", "op@example.com", {
        incompleteSetup: true,
      });

      await expect(requireAdmin()).rejects.toThrow("NEXT_NOT_FOUND");
      await expect(
        requireAdmin({
          allowIncompleteProfile: true,
          allowIncompleteSetup: true,
        }),
      ).rejects.toThrow("NEXT_NOT_FOUND");
    });

    it("as duas opções juntas passam o administrador (as actions e a tela da configuração)", async () => {
      await signUpAndLogin("admin", "admin@example.com", {
        incompleteSetup: true,
        incompleteProfile: true,
      });

      await expect(
        requireAdmin({
          allowIncompleteProfile: true,
          allowIncompleteSetup: true,
        }),
      ).resolves.toMatchObject({ role: "admin" });
    });

    it("com a configuração concluída, o admin passa e a opção não muda nada", async () => {
      await signUpAndLogin("admin", "admin@example.com");

      await expect(requireAdmin()).resolves.toMatchObject({ role: "admin" });
      await expect(
        requireAdmin({ allowIncompleteSetup: true }),
      ).resolves.toMatchObject({ role: "admin" });
    });

    it("com a configuração por concluir e o perfil por completar vem primeiro a configuração", async () => {
      await signUpAndLogin("admin", "admin@example.com", {
        incompleteSetup: true,
        incompleteProfile: true,
      });

      await expect(requireAdmin()).rejects.toThrow(
        "NEXT_REDIRECT /configuracao",
      );
    });
  });
});
