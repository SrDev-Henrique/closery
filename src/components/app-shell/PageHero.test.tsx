import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PageHero } from "./PageHero";

describe("PageHero — hero do fluxo de passagem (handoff #3)", () => {
  it("mostra o título como h1 Satoshi 900 com a fórmula do Greeting: 72px, 60px com área útil abaixo de 900, 44px no celular", () => {
    const { container } = render(<PageHero title="Passagem de turno" />);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1).toHaveTextContent("Passagem de turno");
    expect(h1).toHaveClass(
      "font-heading",
      "text-[72px]",
      "max-md:text-[44px]",
      "md:@max-[899px]/main:text-[60px]",
      "font-black",
      "leading-[0.95]",
      "tracking-[-0.04em]",
      "break-words",
    );
    expect(container.firstElementChild).toHaveClass("pt-6", "max-md:pt-3");
  });

  it("não tem mais a fórmula antiga (44 de base e @min-[900px]/@min-[1040px]), que dava 44 abaixo de 900 e 60 de 900 a 1039", () => {
    render(<PageHero title="Resumo" />);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1).not.toHaveClass(
      "text-[44px]",
      "@min-[900px]/main:text-[60px]",
      "@min-[1040px]/main:text-[72px]",
    );
  });

  it("título longo quebra linha em vez de estourar (break-words)", () => {
    render(
      <PageHero title="Recebimento-e-conferência-de-carga-especial-internacional" />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveClass(
      "break-words",
    );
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

describe("PageHero — espaço de ação e className", () => {
  it("sem ação o h1 fica direto no bloco, como antes (as outras telas não mudam de árvore)", () => {
    render(<PageHero title="Resumo" subtitle="Texto" />);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(
      document.querySelector("[data-slot=page-hero-heading-row]"),
    ).toBeNull();
    expect(document.querySelector("[data-slot=page-hero-action]")).toBeNull();
    expect(h1.parentElement).toHaveClass("flex-col", "items-start", "gap-3.5");
  });

  it("a ação fica à direita do h1, centrada na linha dele, e a descrição fica embaixo em largura inteira", () => {
    render(
      <PageHero
        title="Passagens"
        subtitle="Histórico de passagens de turno"
        action={<button type="button">Filtros</button>}
      />,
    );
    const h1 = screen.getByRole("heading", { level: 1 });
    const action = screen.getByRole("button", { name: "Filtros" });
    const row = h1.parentElement as HTMLElement;

    expect(row).toHaveAttribute("data-slot", "page-hero-heading-row");
    expect(row).toHaveClass(
      "flex",
      "w-full",
      "items-center",
      "justify-between",
    );
    expect(row).toContainElement(action);
    expect(action.parentElement).toHaveAttribute(
      "data-slot",
      "page-hero-action",
    );
    expect(action.parentElement).toHaveClass("flex-none");
    // O h1 vem antes da ação na ordem do DOM (a ação fica à direita).
    expect(
      h1.compareDocumentPosition(action) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    // A descrição não está na linha da ação: fica embaixo, no bloco de largura inteira.
    const subtitle = screen.getByText("Histórico de passagens de turno");
    expect(row).not.toContainElement(subtitle);
    expect(subtitle.parentElement).toBe(row.parentElement);
    expect(subtitle).not.toHaveClass("flex-none");
  });

  it("o voltar continua acima da linha do título quando há ação", () => {
    render(
      <PageHero
        title="Resumo"
        backHref="/passagens"
        action={<button type="button">Ação</button>}
      />,
    );
    const back = screen.getByRole("link", { name: "Voltar" });
    const row = document.querySelector("[data-slot=page-hero-heading-row]");
    expect(row).not.toContainElement(back);
    expect(
      back.compareDocumentPosition(row as Element) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("o h1 da linha com ação pode encolher (min-w-0), para o título longo quebrar em vez de empurrar a ação", () => {
    render(
      <PageHero title="Passagens" action={<button type="button">A</button>} />,
    );
    const row = document.querySelector("[data-slot=page-hero-heading-row]");
    expect(row).toHaveClass("[&>h1]:min-w-0");
  });

  it("className é mesclado na seção: pt-7 troca o pt-6 e o max-md:pt-3 do padrão fica", () => {
    const { container } = render(
      <PageHero title="Passagens" className="pt-7 pb-2" />,
    );
    const section = container.firstElementChild;
    expect(section).toHaveClass(
      "pt-7",
      "pb-2",
      "max-md:pt-3",
      "flex",
      "flex-col",
    );
    expect(section).not.toHaveClass("pt-6");
  });

  it("sem className o padrão de hoje (pt-6, max-md:pt-3, gap-3.5) não muda", () => {
    const { container } = render(<PageHero title="Passagens" />);
    expect(container.firstElementChild).toHaveClass(
      "pt-6",
      "max-md:pt-3",
      "gap-3.5",
    );
  });

  it("action nula ou falsa não abre a linha", () => {
    render(<PageHero title="Passagens" action={null} />);
    expect(
      document.querySelector("[data-slot=page-hero-heading-row]"),
    ).toBeNull();
  });
});
