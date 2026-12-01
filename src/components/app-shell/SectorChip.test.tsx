import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SECTOR_COLOR_BG, SECTOR_COLORS } from "@/features/sectors/colors";
import { SectorChip } from "./SectorChip";

describe("SectorChip", () => {
  it("22px, padding 0 9px, gap 6, Geist Mono 11/500 e o nome visível", () => {
    render(<SectorChip name="ULD" color="lilac" />);
    const chip = screen.getByText("ULD").parentElement;
    expect(chip).toHaveClass(
      "h-[22px]",
      "gap-1.5",
      "px-[9px]",
      "rounded-full",
      "bg-accent",
      "font-mono",
      "text-[11px]",
      "font-medium",
    );
    expect(chip).not.toHaveClass("px-2.5");
  });

  it("a bolinha tem 7px, é decorativa e usa a cor fixa do setor", () => {
    for (const color of SECTOR_COLORS) {
      const { container, unmount } = render(
        <SectorChip name="X" color={color} />,
      );
      const dot = container.querySelector('[aria-hidden="true"]');
      expect(dot).toHaveClass("size-[7px]", "flex-none", "rounded-full");
      expect(dot).toHaveClass(SECTOR_COLOR_BG[color]);
      unmount();
    }
  });

  it("nome de setor longo vira reticências em vez de estourar a linha", () => {
    const name = "Carga especial de longa permanência ".repeat(3).trim();
    render(<SectorChip name={name} color="sky" />);
    const label = screen.getByText(name);
    expect(label).toHaveClass("min-w-0", "truncate");
    expect(label.parentElement).toHaveClass("max-w-full", "min-w-0");
  });

  it("o texto completo continua no DOM para leitor de tela", () => {
    render(<SectorChip name="Setor Teste" color="peach" />);
    expect(screen.getByText("Setor Teste")).toBeInTheDocument();
  });
});
