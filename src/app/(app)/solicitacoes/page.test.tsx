import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import RequestsPage, * as pageModule from "./page";

// O conteúdo real é async (sessão e banco); aqui nunca resolve, então o Suspense mantém o esqueleto.
vi.mock("@/components/solicitacoes/RequestsScreen", () => ({
  RequestsScreen: () => {
    throw new Promise(() => {});
  },
}));

function renderPage() {
  return render(<RequestsPage searchParams={Promise.resolve({})} />);
}

const slot = (root: ParentNode, name: string) =>
  root.querySelector<HTMLElement>(`[data-slot="${name}"]`);
const slots = (root: ParentNode, name: string) =>
  Array.from(root.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`));

describe("/solicitacoes (esqueleto)", () => {
  it("a raiz é a coluna da tela, sem gap, e o hero tem o pt-7 (pt-3 no celular) e o gap de 14 da tela real", () => {
    const { container } = renderPage();
    const root = container.firstElementChild;
    expect(root).toHaveClass("flex", "flex-col");
    expect(root?.className).not.toMatch(/\bgap-/);
    expect(container.querySelector("section")).toHaveClass(
      "flex",
      "flex-col",
      "gap-3.5",
      "pt-7",
      "max-md:pt-3",
    );
  });

  it("o título tem a altura do h1 nos três cortes (68, 57 e 42), na mesma linha da ação, e a descrição vem logo abaixo", () => {
    const { container } = renderPage();
    const title = slot(container, "skeleton-title");
    expect(title).toHaveClass(
      "h-[68px]",
      "md:@max-[899px]/main:h-[57px]",
      "max-md:h-[42px]",
      "rounded-2xl",
    );
    expect(slot(container, "skeleton-new-request")?.parentElement).toBe(
      title?.parentElement,
    );
    expect(slot(container, "skeleton-actions")?.parentElement).toBe(
      title?.parentElement,
    );
    const description = slot(container, "skeleton-description");
    expect(description).toHaveClass("h-[26px]");
    expect(title?.closest("section")).toContainElement(description);
  });

  it('"Nova solicitação" é uma pílula de 188×48 só do desktop; no celular são dois círculos de 48 (filtros e nova)', () => {
    const { container } = renderPage();
    expect(slot(container, "skeleton-new-request")).toHaveClass(
      "h-12",
      "w-[188px]",
      "rounded-full",
      "max-md:hidden",
    );
    const actions = slot(container, "skeleton-actions");
    expect(actions).toHaveClass("md:hidden", "gap-2");
    const circles = slots(actions as HTMLElement, "skeleton");
    expect(circles).toHaveLength(2);
    for (const circle of circles) {
      expect(circle).toHaveClass("size-12", "rounded-full");
    }
  });

  it("não desenha o seletor de setor (o fallback não sabe o papel) nem o botão de voltar", () => {
    const { container } = renderPage();
    expect(slot(container, "skeleton-picker")).toBeNull();
    expect(container.querySelector("a, button")).toBeNull();
  });

  it("a busca é 300×44 (100%×48 no celular), com a pílula Filtros de 94×44 só no desktop, a 32 da descrição (24 no celular)", () => {
    const { container } = renderPage();
    const row = slot(container, "skeleton-search-row");
    expect(row).toHaveClass(
      "mt-8",
      "max-md:mt-6",
      "flex",
      "flex-wrap",
      "items-center",
      "gap-2.5",
    );
    expect(slot(container, "skeleton-search")).toHaveClass(
      "h-11",
      "w-[300px]",
      "rounded-full",
      "max-md:h-12",
      "max-md:w-full",
    );
    expect(slot(container, "skeleton-filters")).toHaveClass(
      "h-11",
      "w-[94px]",
      "rounded-full",
      "max-md:hidden",
    );
  });

  it("o seletor de visão é 390×48 (largura total no celular), a 16 da busca, com a nota à direita só no desktop", () => {
    const { container } = renderPage();
    const row = slot(container, "skeleton-view-row");
    expect(row).toHaveClass("mt-4", "flex", "items-center", "justify-between");
    expect(slot(container, "skeleton-view")).toHaveClass(
      "h-12",
      "w-[390px]",
      "max-w-full",
      "rounded-full",
      "max-md:w-full",
    );
    expect(slot(container, "skeleton-view-note")).toHaveClass(
      "h-[17px]",
      "max-md:hidden",
    );
    expect(row).toContainElement(slot(container, "skeleton-view"));
    expect(row).toContainElement(slot(container, "skeleton-view-note"));
  });

  it("o quadro tem três colunas de raio 30, a 20 da visão; no celular só a primeira aparece, em uma coluna", () => {
    const { container } = renderPage();
    const board = slot(container, "skeleton-board");
    expect(board).toHaveClass(
      "mt-5",
      "grid",
      "grid-cols-3",
      "gap-3.5",
      "max-md:grid-cols-1",
    );
    const columns = slots(board as HTMLElement, "skeleton-column");
    expect(columns).toHaveLength(3);
    for (const column of columns) {
      expect(column).toHaveClass("h-64", "rounded-[30px]");
    }
    expect(columns[0]).not.toHaveClass("max-md:hidden");
    expect(columns[1]).toHaveClass("max-md:hidden");
    expect(columns[2]).toHaveClass("max-md:hidden");
  });

  it("exporta só o componente e o título 'Solicitações'", () => {
    expect(Object.keys(pageModule).sort()).toEqual(["default", "metadata"]);
    expect(pageModule.metadata).toEqual({ title: "Solicitações" });
  });
});
