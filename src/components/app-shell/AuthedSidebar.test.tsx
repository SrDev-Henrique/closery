import { isValidElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AppSidebar } from "@/components/app-shell/AppSidebar";
import { AuthedSidebar } from "@/components/app-shell/AuthedSidebar";
import type { Authz } from "@/features/authz/authz";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({ requireUser: mocks.requireUser }));

function authz(overrides: Partial<Authz> = {}): Authz {
  return {
    userId: "u1",
    name: "Maria Souza",
    email: "maria@example.com",
    role: "operator",
    sectorId: "s1",
    ...overrides,
  };
}

describe("AuthedSidebar", () => {
  beforeEach(() => {
    mocks.requireUser.mockReset();
  });

  it("operador: isAdmin false, com nome, e-mail e a URL do avatar (semente = id) da sessão", async () => {
    mocks.requireUser.mockResolvedValue(authz());

    const element = await AuthedSidebar();

    expect(isValidElement(element)).toBe(true);
    expect(element.type).toBe(AppSidebar);
    expect(element.props).toEqual({
      isAdmin: false,
      userName: "Maria Souza",
      userEmail: "maria@example.com",
      avatarSrc: "/api/avatar/v2/u1",
    });
  });

  it("aceita o perfil por completar e a configuração inicial por concluir (o /bem-vindo do convidado mostra a sidebar antes de Configurar perfil e, para o primeiro administrador, antes da Configuração)", async () => {
    mocks.requireUser.mockResolvedValue(authz({ profileCompleted: false }));

    await AuthedSidebar();

    expect(mocks.requireUser).toHaveBeenCalledWith({
      allowIncompleteProfile: true,
      allowIncompleteSetup: true,
    });
  });

  it("o avatar nasce do id, não do nome (trocar o nome não troca o avatar)", async () => {
    mocks.requireUser.mockResolvedValue(authz({ name: "Outro Nome" }));

    const element = await AuthedSidebar();

    expect(element.props.avatarSrc).toBe("/api/avatar/v2/u1");
  });

  it("a URL do avatar leva a versão da sessão (?v=) e muda quando a combinação muda", async () => {
    mocks.requireUser.mockResolvedValue(
      authz({ avatarVersion: "11-03-08-02-20-00-00-06-ffd5dc" }),
    );
    const before = await AuthedSidebar();
    expect(before.props.avatarSrc).toBe(
      "/api/avatar/v2/u1?v=11-03-08-02-20-00-00-06-ffd5dc",
    );

    mocks.requireUser.mockResolvedValue(
      authz({ avatarVersion: "11-03-08-02-20-00-00-06-c0aede" }),
    );
    const after = await AuthedSidebar();
    expect(after.props.avatarSrc).not.toBe(before.props.avatarSrc);
    expect(after.props.avatarSrc).toBe(
      "/api/avatar/v2/u1?v=11-03-08-02-20-00-00-06-c0aede",
    );
  });

  it("admin: isAdmin true", async () => {
    mocks.requireUser.mockResolvedValue(
      authz({ role: "admin", sectorId: null }),
    );

    const element = await AuthedSidebar();

    expect(element.props.isAdmin).toBe(true);
  });

  it("sem sessão, propaga o redirect de requireUser", async () => {
    mocks.requireUser.mockRejectedValue(new Error("NEXT_REDIRECT"));

    await expect(AuthedSidebar()).rejects.toThrow("NEXT_REDIRECT");
  });
});
