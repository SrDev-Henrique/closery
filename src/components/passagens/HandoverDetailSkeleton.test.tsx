import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HandoverDetailSkeleton } from "./HandoverDetailSkeleton";

function slot(container: HTMLElement, name: string): HTMLElement | null {
  return container.querySelector<HTMLElement>(`[data-slot="${name}"]`);
}

describe("HandoverDetailSkeleton", () => {
  it("desenha a grade do resumo: o rail e a coluna principal com os cartões", () => {
    const { container } = render(<HandoverDetailSkeleton />);

    const rail = slot(container, "rail");
    expect(rail).not.toBeNull();
    expect(rail?.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(1);
    const all = container.querySelectorAll('[data-slot="skeleton"]');
    // 3 do hero (voltar, título, subtítulo) + 4 cartões da coluna + 1 do rail.
    expect(all).toHaveLength(8);
  });

  it("não tem barra fixa (o resumo não tem) e nenhum texto para ler", () => {
    const { container } = render(<HandoverDetailSkeleton />);

    expect(slot(container, "bar")).toBeNull();
    expect(container.textContent).toBe("");
  });

  it("os cartões têm os raios do resumo (32 na coluna, 28 no rail)", () => {
    const { container } = render(<HandoverDetailSkeleton />);

    const rail = slot(container, "rail");
    expect(rail?.querySelector('[data-slot="skeleton"]')).toHaveClass(
      "rounded-[28px]",
    );
    expect(container.querySelectorAll(".rounded-\\[32px\\]")).toHaveLength(4);
  });
});
