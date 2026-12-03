import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AuthHero } from "./AuthHero";

describe("AuthHero", () => {
  it("o título é o heading de nível 1 da página", () => {
    render(<AuthHero title="Entrar no Closery" />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Entrar no Closery" }),
    ).toBeInTheDocument();
  });

  it("mostra a frase de apoio depois do título", () => {
    render(
      <AuthHero title="Entrar no Closery" lead="O acesso é só por convite." />,
    );
    const title = screen.getByRole("heading", { level: 1 });
    const lead = screen.getByText("O acesso é só por convite.");
    expect(
      title.compareDocumentPosition(lead) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("a frase de apoio aceita conteúdo rico (o convite traz um chip dentro dela)", () => {
    render(
      <AuthHero
        title="Você foi convidado"
        lead={
          <>
            Alguém te convidou para o setor <strong>Teste</strong>.
          </>
        }
      />,
    );
    expect(screen.getByText("Teste")).toBeInTheDocument();
  });

  it("sem frase de apoio, só o título aparece", () => {
    const { container } = render(<AuthHero title="Convite indisponível" />);
    expect(container.querySelector("p")).toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });
});
