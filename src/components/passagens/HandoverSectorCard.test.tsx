import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HandoverSectorCard } from "./HandoverSectorCard";

describe("HandoverSectorCard — cartão do setor do fluxo de passagem", () => {
  it("pinta o cartão com a cor do setor e mostra o eyebrow e o nome", () => {
    const { container } = render(
      <HandoverSectorCard color="lilac" sectorName="ULD" />,
    );
    const card = container.firstElementChild;
    if (!(card instanceof HTMLElement)) throw new Error("sem cartão");
    expect(card).toHaveClass(
      "rounded-[32px]",
      "bg-sector-lilac",
      "text-on-pastel",
      "gap-5",
    );
    expect(screen.getByText("Setor")).toHaveClass(
      "font-mono",
      "text-[12px]",
      "uppercase",
      "text-on-pastel-muted",
    );
    const name = screen.getByText("ULD");
    expect(name).toHaveClass(
      "font-heading",
      "text-[40px]",
      "leading-none",
      "font-black",
      "tracking-[-0.03em]",
      "max-md:text-[32px]",
    );
  });

  it("aceita eyebrow, selos e conteúdo por estado", () => {
    render(
      <HandoverSectorCard
        color="sky"
        sectorName="Carga"
        eyebrow="SETOR DE ORIGEM"
        badges={<span>Selo</span>}
      >
        <p>Conteúdo do turno</p>
      </HandoverSectorCard>,
    );
    expect(screen.getByText("SETOR DE ORIGEM")).toBeInTheDocument();
    expect(screen.getByText("Selo")).toBeInTheDocument();
    expect(screen.getByText("Conteúdo do turno")).toBeInTheDocument();
  });
});
