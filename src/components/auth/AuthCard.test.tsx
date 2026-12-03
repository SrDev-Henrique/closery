import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AuthCard, AuthCardFooter, AuthNote, AuthSeparator } from "./AuthCard";

describe("AuthCard", () => {
  it("é uma região com o nome recebido e guarda o conteúdo", () => {
    render(
      <AuthCard label="Entrar">
        <button type="button">Entrar</button>
      </AuthCard>,
    );
    const region = screen.getByRole("region", { name: "Entrar" });
    expect(
      within(region).getByRole("button", { name: "Entrar" }),
    ).toBeInTheDocument();
  });

  it("repassa o resto das props da região (o esqueleto de leitura marca aria-busy)", () => {
    render(
      <AuthCard label="Senha nova" aria-busy="true">
        <p>carregando</p>
      </AuthCard>,
    );
    expect(screen.getByRole("region", { name: "Senha nova" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });
});

describe("AuthSeparator", () => {
  it("é UM separador chamado 'ou'", () => {
    render(<AuthSeparator />);
    expect(screen.getAllByRole("separator")).toHaveLength(1);
    expect(screen.getByRole("separator", { name: "ou" })).toBeInTheDocument();
  });
});

describe("AuthNote e AuthCardFooter", () => {
  it("a nota mostra o texto e o cadeado é decorativo", () => {
    const { container } = render(
      <AuthCardFooter>
        <AuthNote>Peça ao administrador um link para criar outra.</AuthNote>
      </AuthCardFooter>,
    );
    expect(
      screen.getByText("Peça ao administrador um link para criar outra."),
    ).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("o rodapé guarda as linhas na ordem recebida", () => {
    render(
      <AuthCardFooter>
        <AuthNote>primeira</AuthNote>
        <a href="/privacidade">segunda</a>
      </AuthCardFooter>,
    );
    const first = screen.getByText("primeira");
    const second = screen.getByRole("link", { name: "segunda" });
    expect(
      first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
