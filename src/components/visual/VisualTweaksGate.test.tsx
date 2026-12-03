import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { VisualTweaks } from "@/components/visual/VisualTweaks";
import { VisualTweaksGate } from "@/components/visual/VisualTweaksGate";
import type { Authz } from "@/features/authz/authz";

const mocks = vi.hoisted(() => ({ getAuthz: vi.fn() }));

vi.mock("@/lib/auth/session", () => ({ getAuthz: mocks.getAuthz }));

const TOKEN = "0123456789abcdef0123456789abcdef";

function authz(overrides: Partial<Authz> = {}): Authz {
  return {
    userId: "u-ana",
    name: "Ana Teste",
    email: "ana.teste@example.com",
    role: "admin",
    sectorId: null,
    ...overrides,
  };
}

// O ambiente que o scripts/visual/env.sh monta.
function stubVisualEnv() {
  vi.stubEnv("VISUAL_TWEAKS", "1");
  vi.stubEnv("VISUAL_TWEAKS_URL", "http://127.0.0.1:3203");
  vi.stubEnv("VISUAL_TWEAKS_TOKEN", TOKEN);
  vi.stubEnv(
    "DATABASE_URL",
    "postgres://postgres:postgres@127.0.0.1:54332/postgres",
  );
  vi.stubEnv(
    "DATABASE_URL_POOLED",
    "postgres://postgres:postgres@127.0.0.1:54332/postgres",
  );
  vi.stubEnv("VERCEL", undefined);
}

describe("VisualTweaksGate", () => {
  beforeEach(() => {
    mocks.getAuthz.mockReset();
    stubVisualEnv();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("ambiente do app visual e a sessão da Ana: monta o painel com SÓ a URL e o token", async () => {
    mocks.getAuthz.mockResolvedValue(authz());

    const element = await VisualTweaksGate();

    expect(element).not.toBeNull();
    expect(element?.type).toBe(VisualTweaks);
    expect(element?.props).toEqual({
      url: "http://127.0.0.1:3203",
      token: TOKEN,
    });
  });

  it("variável desligada: devolve null SEM ler a sessão (a página não vira dinâmica por causa dele)", async () => {
    vi.stubEnv("VISUAL_TWEAKS", undefined);
    mocks.getAuthz.mockResolvedValue(authz());

    await expect(VisualTweaksGate()).resolves.toBeNull();
    expect(mocks.getAuthz).not.toHaveBeenCalled();
  });

  it("banco que não é o visual: null, e a sessão nem é lida", async () => {
    vi.stubEnv("DATABASE_URL", "postgres://u:s@db.exemplo.com/app");
    vi.stubEnv("DATABASE_URL_POOLED", "postgres://u:s@db.exemplo.com/app");
    mocks.getAuthz.mockResolvedValue(authz());

    await expect(VisualTweaksGate()).resolves.toBeNull();
    expect(mocks.getAuthz).not.toHaveBeenCalled();
  });

  it("na Vercel: null, e a sessão nem é lida", async () => {
    vi.stubEnv("VERCEL", "1");
    mocks.getAuthz.mockResolvedValue(authz());

    await expect(VisualTweaksGate()).resolves.toBeNull();
    expect(mocks.getAuthz).not.toHaveBeenCalled();
  });

  it("outra pessoa (permissão negada): nada é montado", async () => {
    mocks.getAuthz.mockResolvedValue(
      authz({
        userId: "u-diego",
        name: "Diego Teste",
        email: "diego.teste@example.com",
        role: "operator",
        sectorId: "s1",
      }),
    );

    await expect(VisualTweaksGate()).resolves.toBeNull();
  });

  it("sem sessão: nada é montado e o portão não redireciona (a página é quem protege)", async () => {
    mocks.getAuthz.mockResolvedValue(null);

    await expect(VisualTweaksGate()).resolves.toBeNull();
  });
});
