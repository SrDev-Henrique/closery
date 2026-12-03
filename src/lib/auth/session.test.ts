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

import { user } from "@/db/schema";

import {
  createTestAuth,
  sessionCookieOf,
  signUpWithInvite,
} from "../../../test/auth";
import { createTestDb, resetDb, type TestDb } from "../../../test/db";
import { insertInvite, insertSector } from "../../../test/fixtures";
import type { Auth } from "./createAuth";

const holder: { auth: Auth | null; headers: Headers } = vi.hoisted(() => ({
  auth: null,
  headers: new Headers(),
}));

vi.mock("@/lib/auth", () => ({
  get auth() {
    return holder.auth;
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
  holder.auth = createTestAuth(db);
});

afterAll(async () => {
  await client.close();
});

beforeEach(async () => {
  await resetDb(client);
  holder.headers = new Headers();
});

// O cadastro por convite deixa o perfil por completar; os testes de portão que não tratam disso
// completam o perfil logo depois do cadastro (`incompleteProfile` mantém o primeiro acesso).
async function signUpAndLogin(
  role: "admin" | "operator",
  email: string,
  options: { incompleteProfile?: boolean } = {},
): Promise<{ sectorId: string | null }> {
  const auth = holder.auth;
  if (!auth) throw new Error("auth não montado");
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
});
