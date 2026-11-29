import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PageHero } from "./PageHero";

describe("PageHero — hero do fluxo de passagem (handoff #3)", () => {
  it("mostra o título como h1 Satoshi 900 com os três tamanhos do protótipo", () => {
    const { container } = render(<PageHero title="Passagem de turno" />);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1).toHaveTextContent("Passagem de turno");
    expect(h1).toHaveClass(
      "font-heading",
      "text-[44px]",
      "@min-[900px]/main:text-[60px]",
      "@min-[1040px]/main:text-[72px]",
      "font-black",
      "leading-[0.95]",
      "tracking-[-0.04em]",
    );
    expect(container.firstElementChild).toHaveClass("pt-6", "max-md:pt-3");
  });

  it("mostra a descrição de 17px e a linha de contexto mono de 13px", () => {
    render(
      <PageHero
        title="Resumo"
        subtitle="Histórico de passagens de turno"
        context="CORRIGIDA · 28 NOV 2026"
      />,
    );
    expect(screen.getByText("Histórico de passagens de turno")).toHaveClass(
      "text-[17px]",
      "leading-[1.5]",
      "text-muted-foreground",
    );
    const context = screen.getByText("CORRIGIDA · 28 NOV 2026");
    expect(context).toHaveClass(
      "font-mono",
      "text-[13px]",
      "tracking-[0.04em]",
    );
  });

  it("o voltar é um link de 36px com ChevronLeft e rótulo", () => {
    render(<PageHero title="Resumo" backHref="/passagens" />);
    const back = screen.getByRole("link", { name: "Voltar" });
    expect(back).toHaveAttribute("href", "/passagens");
    expect(back).toHaveClass(
      "h-9",
      "max-md:h-11",
      "rounded-full",
      "border-0",
      "bg-card",
      "font-heading",
      "font-bold",
      "pl-2.5",
      "pr-3.5",
    );
    expect(back).toHaveClass("[&_svg:not([class*='size-'])]:size-4");
    expect(back.querySelector("svg")).toHaveClass("lucide-chevron-left");
  });

  it("sem backHref/context/subtitle não desenha esses elementos", () => {
    render(<PageHero title="Resumo" />);
    expect(screen.queryByRole("link", { name: "Voltar" })).toBeNull();
    expect(document.querySelector(".font-mono")).toBeNull();
  });
});
