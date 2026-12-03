import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RequestDetailSkeleton } from "./RequestDetailSkeleton";

const blocks = (root: ParentNode) =>
  root.querySelectorAll("[data-slot='skeleton']");
const panels = (root: ParentNode) =>
  root.querySelectorAll("[data-slot='card'][data-variant='panel']");

describe("RequestDetailSkeleton", () => {
  it("sem layout é a pele da página: ocupado, com os cinco cartões panel e nenhum espaço de selos do preview", () => {
    const { container } = render(<RequestDetailSkeleton />);

    expect(container.firstElementChild).toHaveAttribute("aria-busy", "true");
    expect(blocks(container).length).toBeGreaterThanOrEqual(5);
    expect(panels(container)).toHaveLength(5);
    expect(
      container.querySelector("[data-slot='request-sheet-status']"),
    ).toBeNull();
  });

  it("página: o link, o selo, o h1 de duas linhas e a descrição vêm antes da grade", () => {
    const { container } = render(<RequestDetailSkeleton layout="page" />);

    const firstCard = panels(container)[0];
    expect(firstCard).toBeDefined();
    const header = container.querySelector("header");
    expect(header).not.toBeNull();
    expect(
      (header as HTMLElement).compareDocumentPosition(firstCard as Element) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    // link (1) + selo e parada (2) + h1 em duas linhas (2) + descrição em duas linhas (2).
    expect(blocks(header as HTMLElement)).toHaveLength(7);
  });

  it("página: o h1 em esqueleto tem os três tamanhos (36 no celular, 48 e 60 por área útil)", () => {
    const { container } = render(<RequestDetailSkeleton layout="page" />);

    const lines = [
      ...container.querySelectorAll<HTMLElement>(
        "header [data-slot='skeleton']",
      ),
    ].filter((block) => block.className.includes("@min-[900px]/main:h-[60px]"));
    expect(lines).toHaveLength(2);
    for (const line of lines) {
      expect(line).toHaveClass("h-9", "md:h-12");
    }
  });

  it("página: nada legível (só blocos), para o leitor de tela não anunciar texto falso", () => {
    const { container } = render(<RequestDetailSkeleton layout="page" />);

    expect(container.textContent).toBe("");
  });

  it("preview: ocupado, com a barra de selos e os blocos do corpo, sem cartão e nunca em duas colunas", () => {
    const { container } = render(<RequestDetailSkeleton layout="sheet" />);

    expect(container.firstElementChild).toHaveAttribute("aria-busy", "true");
    expect(panels(container)).toHaveLength(0);
    expect(container.querySelector("header")).toBeNull();
    expect(container.querySelector("[class*='grid-cols']")).toBeNull();
    expect(container.querySelector("[class*='/main:']")).toBeNull();
    expect(blocks(container).length).toBeGreaterThanOrEqual(8);
  });

  it("preview: os selos em esqueleto vão para a barra do painel (o RequestSheetStatus), não ficam no espaço do corpo", () => {
    const { container } = render(<RequestDetailSkeleton layout="sheet" />);

    expect(
      container.querySelector("[data-slot='request-sheet-status']"),
    ).toBeNull();
    // Fora de um RequestSheet os dois blocos de selo (altura 28) são desenhados no lugar, antes do título.
    const first = container.firstElementChild?.firstElementChild;
    const second = first?.nextElementSibling;
    expect(first).toHaveClass("h-7", "rounded-full");
    expect(second).toHaveClass("h-7", "rounded-full");
  });

  it("preview: nada legível (só blocos)", () => {
    const { container } = render(<RequestDetailSkeleton layout="sheet" />);

    expect(container.textContent).toBe("");
  });
});
