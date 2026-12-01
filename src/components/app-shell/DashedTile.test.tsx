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
