import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProfileCard } from "./ProfileCard";

const SRC = "data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C/svg%3E";

function setup(role: "admin" | "operator" = "admin") {
  return render(
    <ProfileCard
      name="Ana Teste"
      email="ana@teste.dev"
      role={role}
      avatarSrc={SRC}
    />,
  );
}

describe("ProfileCard", () => {
  it("é a região 'Seu perfil', com o nome e o e-mail da pessoa", () => {
    setup();
    const region = screen.getByRole("region", { name: "Seu perfil" });
    expect(region).toHaveTextContent("Ana Teste");
    expect(region).toHaveTextContent("ana@teste.dev");
  });

  it("o título do cartão é um h2 só para quem usa leitor de tela", () => {
    setup();
    expect(
      screen.getByRole("heading", { level: 2, name: "Seu perfil" }),
    ).toBeInTheDocument();
    // O nome não vira título: só o título do cartão entra no índice de títulos.
    expect(screen.getAllByRole("heading")).toHaveLength(1);
  });

  it("o chip do papel diz ADMIN para o administrador e COLEGA para o operador", () => {
    const { unmount } = setup("admin");
    expect(screen.getByText("ADMIN")).toBeInTheDocument();
    expect(screen.queryByText("COLEGA")).not.toBeInTheDocument();
    unmount();

    setup("operator");
    expect(screen.getByText("COLEGA")).toBeInTheDocument();
    expect(screen.queryByText("ADMIN")).not.toBeInTheDocument();
  });

  it("o avatar é decorativo: sem texto alternativo e sem botão para editar", () => {
    const { container } = setup();
    const img = container.querySelector("img");
    expect(img).toHaveAttribute("src", SRC);
    expect(img).toHaveAttribute("alt", "");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
