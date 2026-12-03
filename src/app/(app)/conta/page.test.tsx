import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ContaPage, * as pageModule from "./page";

// A sessão é dado de requisição: aqui ela nunca chega, então o Suspense mantém o esqueleto na tela.
vi.mock("@/lib/auth/session", () => ({
  requireUser: () => new Promise(() => {}),
}));
vi.mock("@/components/auth/PasskeyManager", () => ({
  PasskeyManager: () => null,
}));
// O formulário do "Editar perfil" chega à Server Action, que abre o banco ao ser importada.
vi.mock("@/components/profile/ProfileSetup", () => ({
  ProfileSetup: () => null,
}));
vi.mock("@/db", () => ({ db: {} }));

describe("/conta", () => {
  it("o título 'Conta' aparece já na primeira resposta, antes da sessão chegar", () => {
    const { container } = render(<ContaPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Conta" }),
    ).toBeInTheDocument();
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    // Nenhum dado da pessoa antes da sessão.
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sair" })).toBeNull();
  });

  it("exporta só o componente e o título 'Conta'", () => {
    expect(Object.keys(pageModule).sort()).toEqual(["default", "metadata"]);
    expect(pageModule.metadata).toEqual({ title: "Conta" });
  });
});
