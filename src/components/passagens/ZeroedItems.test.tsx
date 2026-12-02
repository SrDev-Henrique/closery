import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  MotionTree,
  recordStyle,
  stubReducedMotion,
} from "../../../test/motion";
import { ZeroedItems } from "./ZeroedItems";

const CHEVRON = '[data-slot="zeroed-chevron"]';

const ITEMS = [
  { itemId: "a", name: "Cinta azul" },
  { itemId: "b", name: "Stretch" },
];

function renderZeroed(props: Partial<Parameters<typeof ZeroedItems>[0]> = {}) {
  return render(
    <MotionTree>
      <ZeroedItems count={ITEMS.length} items={ITEMS} {...props} />
    </MotionTree>,
  );
}

function chevron(): HTMLElement {
  const found = document.querySelector<HTMLElement>(CHEVRON);
  if (!found) throw new Error("chevron ausente");
  return found;
}

function rotateOf(transform: string): number {
  const match = /rotate\((-?[\d.]+)deg\)/i.exec(transform);
  return match ? Number(match[1]) : 0;
}

function detailsOf(): HTMLDetailsElement {
  const found = screen.getByText(/^Demais itens: 0 /).closest("details");
  if (!found) throw new Error("sem <details>");
  return found;
}

describe("ZeroedItems", () => {
  let restoreMedia: () => void = () => {};

  afterEach(() => {
    restoreMedia();
    restoreMedia = () => {};
  });

  it("sem itens zerados não escreve nada", () => {
    const { container } = renderZeroed({ count: 0, items: [] });

    expect(container).toBeEmptyDOMElement();
  });

  it("o rótulo diz quantos são, começa recolhido e guarda os nomes na ordem recebida", () => {
    renderZeroed();

    expect(screen.getByText("Demais itens: 0 (2)")).toBeInTheDocument();
    expect(detailsOf()).not.toHaveAttribute("open");
    const names = within(detailsOf())
      .getAllByRole("listitem")
      .map((row) => row.textContent);
    expect(names).toEqual(["Cinta azul", "Stretch"]);
  });

  it("clicar no rótulo abre e fecha", () => {
    renderZeroed();
    const label = screen.getByText("Demais itens: 0 (2)");

    fireEvent.click(label);
    expect(detailsOf()).toHaveAttribute("open");
    fireEvent.click(label);
    expect(detailsOf()).not.toHaveAttribute("open");
  });

  it("é um cartão de raio 24 com o rótulo de 56px de altura mínima e o chevron decorativo", () => {
    renderZeroed();

    expect(detailsOf()).toHaveClass("rounded-[24px]", "bg-card");
    const summary = detailsOf().querySelector("summary");
    expect(summary).toHaveClass(
      "min-h-14",
      "font-heading",
      "text-base",
      "font-bold",
    );
    expect(chevron().querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("o foco no resumo é um contorno de 2px por dentro do cartão, sem ring", () => {
    renderZeroed();

    const summary = detailsOf().querySelector("summary");
    expect(summary).toHaveClass(
      "focus-visible:outline-2",
      "focus-visible:outline-solid",
      "focus-visible:outline-foreground",
      "focus-visible:-outline-offset-2",
    );
    expect(summary?.className).not.toMatch(/focus-visible:ring/);
  });

  it("limite: nome de item muito longo quebra linha, sem estourar o cartão", () => {
    const long =
      "Capa plástica de proteção para palete de carga especial ".repeat(4);
    renderZeroed({ count: 1, items: [{ itemId: "x", name: long.trim() }] });

    expect(screen.getByText(long.trim())).toHaveClass("break-words");
  });

  it("o chevron não anima na carga e gira até 180° passando por valores no meio", async () => {
    restoreMedia = stubReducedMotion(false);
    renderZeroed();
    expect(rotateOf(chevron().style.transform)).toBe(0);

    const seen = await recordStyle(chevron(), "transform", 700, () => {
      fireEvent.click(screen.getByText("Demais itens: 0 (2)"));
    });
    const angles = seen.map(rotateOf);
    expect(angles.some((angle) => angle > 0 && angle < 180)).toBe(true);
    // A mola assenta no fim; o fim se espera, não se cronometra (a suíte inteira roda em paralelo).
    await waitFor(() => expect(rotateOf(chevron().style.transform)).toBe(180), {
      timeout: 3000,
    });
  });

  it("com movimento reduzido, o chevron troca na hora (nenhum valor no meio)", async () => {
    restoreMedia = stubReducedMotion(true);
    renderZeroed();

    const seen = await recordStyle(chevron(), "transform", 300, () => {
      fireEvent.click(screen.getByText("Demais itens: 0 (2)"));
    });
    const angles = seen.map(rotateOf);
    expect(angles.at(-1)).toBe(180);
    expect(angles.filter((angle) => angle > 0 && angle < 180)).toEqual([]);
  });

  it("usa só tokens de cor", () => {
    const { container } = renderZeroed();

    expect(container.innerHTML).not.toMatch(
      /\b(?:text|bg|border)-(?:red|green|blue|yellow|orange|amber|slate|gray)-\d/,
    );
    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});
