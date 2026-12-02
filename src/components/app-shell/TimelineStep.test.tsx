import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DashedTile } from "@/components/app-shell/DashedTile";
import { TimelineStep } from "@/components/app-shell/TimelineStep";

function line(item: HTMLElement): HTMLElement | null {
  return item.querySelector<HTMLElement>('[data-slot="timeline-line"]');
}

describe("TimelineStep", () => {
  it("é um item de lista com o marcador e o conteúdo", () => {
    render(
      <ol>
        <TimelineStep marker={<span data-testid="marker" />}>
          <p>Entregue por Bruno Teste.</p>
        </TimelineStep>
      </ol>,
    );

    const item = screen.getByRole("listitem");
    expect(within(item).getByTestId("marker")).toBeInTheDocument();
    expect(
      within(item).getByText("Entregue por Bruno Teste."),
    ).toBeInTheDocument();
  });

  it("passo que não é o último leva a linha vertical de 2px, decorativa", () => {
    render(
      <ol>
        <TimelineStep marker={<span />}>A</TimelineStep>
        <TimelineStep marker={<span />} last>
          B
        </TimelineStep>
      </ol>,
    );

    const [first] = screen.getAllByRole("listitem");
    const drawn = line(first as HTMLElement);
    expect(drawn).toHaveAttribute("aria-hidden", "true");
    expect(drawn).toHaveClass("w-0.5", "flex-1", "bg-border");
  });

  it("o último passo não tem linha nem respiro embaixo", () => {
    render(
      <ol>
        <TimelineStep marker={<span />} last>
          Último
        </TimelineStep>
      </ol>,
    );

    const item = screen.getByRole("listitem");
    expect(line(item)).toBeNull();
    expect(item).toHaveClass("pb-0");
    expect(item).not.toHaveClass("pb-4");
  });

  it("três passos: duas linhas, e a última não existe", () => {
    render(
      <ol>
        <TimelineStep marker={<span />}>1</TimelineStep>
        <TimelineStep marker={<span />}>2</TimelineStep>
        <TimelineStep marker={<span />} last>
          3
        </TimelineStep>
      </ol>,
    );

    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => line(item) !== null)).toEqual([
      true,
      true,
      false,
    ]);
    expect(
      document.querySelectorAll('[data-slot="timeline-line"]'),
    ).toHaveLength(2);
  });

  it("um passo só (sem last) ainda desenha a linha; quem sabe que é o último passa last", () => {
    render(
      <ol>
        <TimelineStep marker={<span />}>Único</TimelineStep>
      </ol>,
    );

    expect(line(screen.getByRole("listitem"))).not.toBeNull();
  });

  it("o espaçamento padrão é gap 14 e respiro de 16; className troca os dois sem duplicar", () => {
    render(
      <ol>
        <TimelineStep marker={<span />}>Padrão</TimelineStep>
        <TimelineStep marker={<span />} className="gap-3 pb-[18px]">
          Entrega
        </TimelineStep>
      </ol>,
    );

    const [standard, custom] = screen.getAllByRole("listitem");
    expect(standard).toHaveClass("gap-3.5", "pb-4");
    expect(custom).toHaveClass("gap-3", "pb-[18px]");
    expect(custom).not.toHaveClass("gap-3.5");
    expect(custom).not.toHaveClass("pb-4");
  });

  it("aceita o DashedTile como marcador (o recebimento que ainda não houve)", () => {
    render(
      <ol>
        <TimelineStep marker={<DashedTile size={40} />} last>
          Aguardando recebimento.
        </TimelineStep>
      </ol>,
    );

    const item = screen.getByRole("listitem");
    expect(item.querySelector('[class*="border-dashed"]')).not.toBeNull();
    expect(
      within(item).getByText("Aguardando recebimento."),
    ).toBeInTheDocument();
  });

  it("texto longo quebra dentro da coluna do conteúdo (min-w-0) e não empurra o marcador", () => {
    const long = "Nome muito longo ".repeat(20).trim();
    render(
      <ol>
        <TimelineStep marker={<span data-testid="marker" />}>
          {long}
        </TimelineStep>
      </ol>,
    );

    expect(screen.getByText(long)).toHaveClass("min-w-0", "flex-1");
    expect(screen.getByTestId("marker").parentElement).toHaveClass("flex-none");
  });

  it("conteúdo vazio não quebra o passo", () => {
    render(
      <ol>
        <TimelineStep marker={<span />}>{null}</TimelineStep>
      </ol>,
    );

    expect(screen.getByRole("listitem")).toBeInTheDocument();
  });
});
