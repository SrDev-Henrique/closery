import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SECTOR_COLOR_BG, SECTOR_COLORS } from "@/features/sectors/colors";
import { SectorChip } from "./SectorChip";

describe("SectorChip", () => {
  it("mostra o nome do setor", () => {
    render(<SectorChip name="Setor Teste" color="lilac" />);
    expect(screen.getByText("Setor Teste")).toBeInTheDocument();
  });

  it.each(SECTOR_COLORS)("a bolinha usa a cor fixa do setor (%s)", (color) => {
    const { container } = render(<SectorChip name="Setor" color={color} />);
    const dot = container.querySelector('[aria-hidden="true"]');
    expect(dot).toHaveClass("size-[7px]", "rounded-full");
    expect(dot).toHaveClass(SECTOR_COLOR_BG[color]);
  });

  it("a pílula tem 22px, fundo accent e não quebra o nome longo em duas linhas", () => {
    const { container } = render(
      <SectorChip name="Setor com um nome bem longo mesmo" color="sky" />,
    );
    expect(container.firstElementChild).toHaveClass(
      "h-[22px]",
      "rounded-full",
      "bg-accent",
      "whitespace-nowrap",
    );
  });
});
