import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DashedTile } from "./DashedTile";

function tile(container: HTMLElement): HTMLElement {
  const element = container.firstElementChild;
  if (!(element instanceof HTMLElement)) throw new Error("DashedTile vazio");
  return element;
}

describe("DashedTile", () => {
  it("é decorativo e tem a borda tracejada e o raio da linha do histórico", () => {
    const { container } = render(<DashedTile size={44} />);
    const element = tile(container);

    expect(element).toHaveAttribute("aria-hidden", "true");
    expect(element).toHaveClass(
      "flex-none",
      "rounded-[15px]",
      "border-2",
      "border-dashed",
      "border-muted-foreground/60",
    );
  });

  it("size vira largura e altura em pixels", () => {
    const { container } = render(<DashedTile size={44} />);
    expect(tile(container)).toHaveStyle({ width: "44px", height: "44px" });
  });

  it("outro size acompanha", () => {
    const { container } = render(<DashedTile size={36} />);
    expect(tile(container)).toHaveStyle({ width: "36px", height: "36px" });
  });

  it("sem tilt não escreve transform", () => {
    const { container } = render(<DashedTile size={44} />);
    expect(tile(container).style.transform).toBe("");
  });

  it("tilt 0 também não escreve transform", () => {
    const { container } = render(<DashedTile size={44} tilt={0} />);
    expect(tile(container).style.transform).toBe("");
  });

  it("tilt gira em graus (positivo e negativo)", () => {
    const first = render(<DashedTile size={44} tilt={-4} />);
    expect(tile(first.container)).toHaveStyle({ transform: "rotate(-4deg)" });
    const second = render(<DashedTile size={44} tilt={3.5} />);
    expect(tile(second.container)).toHaveStyle({
      transform: "rotate(3.5deg)",
    });
  });

  it("radius numérico vai no style e tira o raio de 15 (o tile de 40 da linha do tempo, raio 14)", () => {
    const { container } = render(<DashedTile size={40} radius={14} />);
    const element = tile(container);
    expect(element).toHaveStyle({ borderRadius: "14px" });
    expect(element).not.toHaveClass("rounded-[15px]");
    expect(element).not.toHaveClass("rounded-full");
    expect(element).toHaveClass("border-2", "border-dashed", "flex-none");
  });

  it('radius="full" é redondo (o indicador de 22px do checklist), sem o raio de 15', () => {
    const { container } = render(<DashedTile size={22} radius="full" />);
    const element = tile(container);
    expect(element).toHaveClass("rounded-full");
    expect(element).not.toHaveClass("rounded-[15px]");
    expect(element.style.borderRadius).toBe("");
    expect(element).toHaveStyle({ width: "22px", height: "22px" });
  });

  it("radius 0 é quadrado: 0 é um raio de verdade e não cai no padrão", () => {
    const { container } = render(<DashedTile size={22} radius={0} />);
    const element = tile(container);
    expect(element).not.toHaveClass("rounded-[15px]");
    expect(element.style.borderRadius).toMatch(/^0(px)?$/);
  });

  it.each([
    -4,
    Number.NaN,
    Number.POSITIVE_INFINITY,
  ])("radius inválido (%s) cai no raio de 15 de hoje", (radius) => {
    const { container } = render(<DashedTile size={44} radius={radius} />);
    const element = tile(container);
    expect(element).toHaveClass("rounded-[15px]");
    expect(element.style.borderRadius).toBe("");
  });

  it("radius e tilt juntos: o giro e o raio convivem no style", () => {
    const { container } = render(
      <DashedTile size={40} radius={14} tilt={-4} />,
    );
    expect(tile(container)).toHaveStyle({
      borderRadius: "14px",
      transform: "rotate(-4deg)",
    });
  });

  it("className de quem usa troca a cor da borda (o indicador do checklist, sem o /60)", () => {
    const { container } = render(
      <DashedTile
        size={22}
        radius="full"
        className="border-muted-foreground"
      />,
    );
    const element = tile(container);
    expect(element).toHaveClass("border-muted-foreground");
    expect(element).not.toHaveClass("border-muted-foreground/60");
  });

  it("className é somada e children entram dentro", () => {
    const { container } = render(
      <DashedTile size={44} className="ml-2">
        <span>x</span>
      </DashedTile>,
    );
    const element = tile(container);
    expect(element).toHaveClass("ml-2", "border-dashed");
    expect(element).toHaveTextContent("x");
  });
});
