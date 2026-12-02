import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { HandoverSummary } from "@/features/handovers/summary";
import { SECTOR_COLOR_BG, SECTOR_COLORS } from "@/features/sectors/colors";
import { spDate } from "../../../test/clock";
import { HandoverSummaryCard } from "./HandoverSummaryCard";

function summary(overrides: Partial<HandoverSummary> = {}): HandoverSummary {
  return {
    id: "h-1",
    ref: {
      sectorId: "s-1",
      shiftId: "t-1",
      operationalDate: "2026-11-26",
    },
    status: "delivered",
    situation: "awaiting",
    corrected: false,
    sectorName: "ULD",
    sectorColor: "lilac",
    sectorActive: true,
    shiftName: "Turno 2",
    shiftStartsAt: "14:00",
    shiftEndsAt: "22:00",
    nextShiftText: "",
    occurrencesText: "",
    highlighted: { controls: [], stock: [] },
    zeroed: { count: 0, items: [] },
    deliveredByName: "Bruno Teste",
    deliveredById: "u-bruno",
    deliveredAt: spDate("2026-11-26", "21:52"),
    confirmedByName: null,
    confirmedById: null,
    confirmedAt: null,
    confirmationNote: null,
    corrections: [],
    capabilities: {
      canView: true,
      canEditDirectly: false,
      canDeliver: false,
      canConfirm: true,
      canCorrectWithReason: false,
    },
    ...overrides,
  };
}

function card(container: HTMLElement): HTMLElement {
  const found = container.querySelector<HTMLElement>('[data-slot="card"]');
  if (!found) throw new Error("sem cartão");
  return found;
}

describe("HandoverSummaryCard", () => {
  it("mostra o setor, o turno, o horário grande do turno e a data", () => {
    render(<HandoverSummaryCard summary={summary()} />);

    expect(screen.getByText("Setor")).toBeInTheDocument();
    expect(screen.getByText("ULD")).toBeInTheDocument();
    expect(screen.getByText("Turno 2")).toHaveClass(
      "font-heading",
      "text-xl",
      "font-bold",
    );
    const time = screen.getByText("14:00–22:00");
    expect(time).toHaveClass(
      "font-heading",
      "text-[56px]",
      "font-black",
      "tabular-nums",
      "max-md:text-[44px]",
    );
    expect(screen.getByText("26/11/2026")).toHaveClass(
      "font-mono",
      "text-sm",
      "text-on-pastel-muted",
    );
  });

  it.each(
    SECTOR_COLORS,
  )("o cartão usa a cor do setor (%s), nunca outra", (color) => {
    const { container } = render(
      <HandoverSummaryCard summary={summary({ sectorColor: color })} />,
    );

    expect(card(container)).toHaveClass(SECTOR_COLOR_BG[color]);
  });

  it("Aguardando: bloco pendente com o rótulo da situação", () => {
    render(<HandoverSummaryCard summary={summary()} />);

    expect(screen.getByText("Aguardando recebimento")).toHaveClass(
      "bg-on-pastel/10",
      "text-on-pastel",
    );
  });

  it("Confirmada com nome: 'Confirmada por {nome}' no bloco verde", () => {
    render(
      <HandoverSummaryCard
        summary={summary({
          status: "confirmed",
          situation: "confirmed",
          confirmedByName: "Carla Teste",
          confirmedById: "u-carla",
          confirmedAt: spDate("2026-11-26", "22:06"),
        })}
      />,
    );

    expect(screen.getByText("Confirmada por Carla Teste")).toHaveClass(
      "bg-on-pastel-success-soft",
      "text-on-pastel-success",
    );
  });

  it("Confirmada sem nome (pessoa removida): só 'Confirmada'", () => {
    render(
      <HandoverSummaryCard
        summary={summary({
          status: "confirmed",
          situation: "confirmed",
          confirmedByName: null,
        })}
      />,
    );

    expect(screen.getByText("Confirmada")).toBeInTheDocument();
  });

  it("Não confirmada: bloco de aviso com os tokens fixos e ícone decorativo", () => {
    const { container } = render(
      <HandoverSummaryCard summary={summary({ situation: "unconfirmed" })} />,
    );

    const block = screen.getByText("Não confirmada");
    expect(block).toHaveClass(
      "bg-on-pastel-warning-soft",
      "text-on-pastel-warning",
    );
    expect(block.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(card(container)).toContainElement(block);
  });

  it("sem situação (nunca no resumo, mas o tipo permite): não escreve o bloco de status", () => {
    const { container } = render(
      <HandoverSummaryCard summary={summary({ situation: null })} />,
    );

    expect(container.querySelector("p")).toBeNull();
  });

  it("com correções: o selo Corrigida fica dentro do cartão, com ícone decorativo", () => {
    const { container } = render(
      <HandoverSummaryCard summary={summary({ corrected: true })} />,
    );

    const badge = screen.getByText("Corrigida");
    expect(card(container)).toContainElement(badge);
    expect(badge.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("sem correções: nenhum selo", () => {
    render(<HandoverSummaryCard summary={summary({ corrected: false })} />);

    expect(screen.queryByText("Corrigida")).not.toBeInTheDocument();
  });

  it("limites: turno que atravessa a meia-noite, nome de turno longo e setor longo não estouram nem somem", () => {
    const longShift = "Turno da madrugada com um nome bem comprido para testar";
    const { container } = render(
      <HandoverSummaryCard
        summary={summary({
          sectorName: "Operações aeroportuárias de carga especial",
          shiftName: longShift,
          shiftStartsAt: "22:00",
          shiftEndsAt: "06:00",
        })}
      />,
    );

    const inside = within(card(container));
    expect(inside.getByText("22:00–06:00")).toBeInTheDocument();
    expect(inside.getByText(longShift)).toHaveClass("break-words");
    expect(
      inside.getByText("Operações aeroportuárias de carga especial"),
    ).toBeInTheDocument();
  });

  it("usa só tokens de cor", () => {
    const { container } = render(
      <HandoverSummaryCard summary={summary({ corrected: true })} />,
    );

    expect(container.innerHTML).not.toMatch(
      /\b(?:text|bg|border)-(?:red|green|blue|yellow|orange|amber|slate|gray)-\d/,
    );
    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});
