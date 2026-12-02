import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PAGE_HERO_BACK_CLASS, PageHero } from "./PageHero";

describe("PageHero: voltar substituível (a Corrigir com motivo protege a saída)", () => {
  it("o slot `back` entra no lugar do link e o backHref é ignorado", () => {
    render(
      <PageHero
        title="Corrigir passagem"
        backHref="/passagens"
        backLabel="Resumo"
        back={
          <a href="/passagens/x" className={PAGE_HERO_BACK_CLASS}>
            Resumo
          </a>
        }
      />,
    );

    const links = screen.getAllByRole("link", { name: "Resumo" });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "/passagens/x");
  });

  it("sem o slot o link de sempre continua igual", () => {
    render(
      <PageHero title="Resumo" backHref="/passagens" backLabel="Voltar" />,
    );

    expect(screen.getByRole("link", { name: "Voltar" })).toHaveAttribute(
      "href",
      "/passagens",
    );
  });

  it("sem `back` nem `backHref` não desenha nenhum voltar", () => {
    render(<PageHero title="Resumo" />);

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("a classe exportada é a do voltar de 36px (44 no celular), pílula, Satoshi 700", () => {
    expect(PAGE_HERO_BACK_CLASS.split(" ")).toEqual(
      expect.arrayContaining([
        "h-9",
        "max-md:h-11",
        "rounded-full",
        "border-0",
        "bg-card",
        "font-heading",
        "font-bold",
        "pl-2.5",
        "pr-3.5",
      ]),
    );
  });
});
