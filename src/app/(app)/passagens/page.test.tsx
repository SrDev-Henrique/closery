import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import HistoryPage, * as pageModule from "./page";

// O conteúdo real é async (sessão e banco); aqui nunca resolve, então o Suspense mantém o esqueleto.
vi.mock("@/components/passagens/HandoverHistory", () => ({
  HandoverHistory: () => {
    throw new Promise(() => {});
  },
}));

function renderPage() {
  return render(<HistoryPage searchParams={Promise.resolve({})} />);
}

const skeletons = (root: ParentNode) =>
  Array.from(root.querySelectorAll<HTMLElement>('[data-slot="skeleton"]'));

describe("/passagens (esqueleto)", () => {
  it("a raiz é a coluna da tela, sem gap, e o hero tem o pt-7 da tela real", () => {
    const { container } = renderPage();
    const root = container.firstElementChild;
    expect(root).toHaveClass("flex", "flex-col");
    expect(root?.className).not.toMatch(/\bgap-/);
    const hero = container.querySelector("section");
    expect(hero).toHaveClass("gap-3.5", "pt-7", "max-md:pt-3");
  });

  it("o título tem a altura do h1 nos três cortes (68, 57 e 42) e a descrição vem logo abaixo", () => {
    const { container } = renderPage();
    const title = container.querySelector(
      '[data-slot="skeleton-title"]',
    ) as HTMLElement;
    expect(title).toHaveClass(
      "h-[68px]",
      "md:@max-[899px]/main:h-[57px]",
      "max-md:h-[42px]",
      "rounded-2xl",
    );
    const description = container.querySelector(
      '[data-slot="skeleton-description"]',
    );
    expect(description).toHaveClass("h-[26px]");
    expect(title.closest("section")).toContainElement(
      description as HTMLElement,
    );
  });

  it("o círculo do botão de filtros só aparece no celular, à direita do título", () => {
    const { container } = renderPage();
    const circle = container.querySelector(
      '[data-slot="skeleton-filters-button"]',
    );
    expect(circle).toHaveClass("size-12", "rounded-full", "md:hidden");
    const title = container.querySelector('[data-slot="skeleton-title"]');
    expect(circle?.parentElement).toBe(title?.parentElement);
  });

  it("não desenha o seletor de setor (o fallback não sabe o papel)", () => {
    const { container } = renderPage();
    expect(container.querySelector('[data-slot="skeleton-picker"]')).toBeNull();
    // Nenhum bloco de 48px na raiz além do círculo do botão.
    const tall = skeletons(container).filter((node) =>
      node.className.split(/\s+/).includes("h-12"),
    );
    expect(tall).toHaveLength(0);
  });

  it("a barra de filtros é de 860 para cima: 4 pílulas de 44px nas larguras medidas, a 32 da descrição", () => {
    const { container } = renderPage();
    const bar = container.querySelector('[data-slot="skeleton-bar"]');
    expect(bar).toHaveClass("mt-8", "max-md:hidden");
    const pills = skeletons(bar as HTMLElement);
    expect(pills).toHaveLength(4);
    for (const pill of pills) expect(pill).toHaveClass("h-11", "rounded-full");
    expect(pills[0]).toHaveClass("w-[330px]");
    expect(pills.slice(1).map((pill) => pill.className)).toEqual([
      expect.stringContaining("w-[199px]"),
      expect.stringContaining("w-[181px]"),
      expect.stringContaining("w-[156px]"),
    ]);
  });

  it("o resumo (texto mono e contagem) fica a 24 e o conteúdo a 16 da lista", () => {
    const { container } = renderPage();
    const summary = container.querySelector('[data-slot="skeleton-summary"]');
    expect(summary).toHaveClass("mt-6", "items-baseline", "justify-between");
    expect(skeletons(summary as HTMLElement)).toHaveLength(2);
    expect(container.querySelector('[data-slot="skeleton-list"]')).toHaveClass(
      "pt-4",
    );
  });

  it("dois grupos de dia: cabeçalho e um cartão de raio 28 com 3 linhas de 72px separadas por borda", () => {
    const { container } = renderPage();
    const groups = container.querySelectorAll('[data-slot="skeleton-group"]');
    expect(groups).toHaveLength(2);
    for (const group of groups) {
      const header = group.querySelector('[data-slot="skeleton-group-header"]');
      expect(header).toHaveClass("h-[27px]");
      const card = group.querySelector('[data-slot="skeleton-card"]');
      expect(card).toHaveClass("rounded-[28px]", "bg-card", "p-1.5");
      const rows = card?.querySelectorAll('[data-slot="skeleton-row"]');
      expect(rows).toHaveLength(3);
      for (const row of rows ?? []) {
        expect(row).toHaveClass(
          "mx-3.5",
          "border-t",
          "border-border",
          "py-3.5",
          "first:border-t-0",
        );
        expect(skeletons(row as HTMLElement)[0]).toHaveClass(
          "h-11",
          "rounded-[15px]",
        );
      }
    }
    // Entre os grupos, 28 (como na lista).
    expect(groups[0]?.parentElement).toHaveClass("flex", "flex-col", "gap-7");
  });

  it("exporta só o componente e o título 'Passagens'", () => {
    expect(Object.keys(pageModule).sort()).toEqual(["default", "metadata"]);
    expect(pageModule.metadata).toEqual({ title: "Passagens" });
  });
});
