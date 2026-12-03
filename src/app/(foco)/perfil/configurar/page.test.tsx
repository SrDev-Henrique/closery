import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ConfigurarPerfilPage, * as pageModule from "./page";

// A sessão é dado de requisição: aqui ela nunca chega, então o Suspense mantém os esqueletos na tela.
vi.mock("@/lib/auth/session", () => ({
  requireUser: () => new Promise(() => {}),
}));
// O formulário chega à Server Action, que abre o banco ao ser importada.
vi.mock("@/components/profile/ProfileSetup", () => ({
  ProfileSetup: () => null,
}));
vi.mock("@/db", () => ({ db: {} }));

describe("/perfil/configurar", () => {
  it("o eyebrow e o lead aparecem já na primeira resposta, antes da sessão chegar", () => {
    const { container } = render(<ConfigurarPerfilPage />);

    expect(
      container.querySelector('[data-slot="profile-setup-eyebrow"]'),
    ).toHaveTextContent(/\S/);
    expect(
      container.querySelector('[data-slot="profile-setup-lead"]'),
    ).toHaveTextContent(/\S/);
    // O "Olá, {nome}." e o formulário esperam a sessão: nada da pessoa antes dela.
    expect(screen.queryByRole("heading", { level: 1 })).not.toBeInTheDocument();
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it("exporta só o componente e o título 'Configurar perfil'", () => {
    expect(Object.keys(pageModule).sort()).toEqual(["default", "metadata"]);
    expect(pageModule.metadata).toEqual({ title: "Configurar perfil" });
  });
});
