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

type Spacing = "default" | "request" | "request-sheet";

/** Dois passos (o segundo é o último) com o `spacing` pedido; devolve os dois `<li>`. */
function twoSteps(spacing?: Spacing): [HTMLElement, HTMLElement] {
  render(
    <ol>
      <TimelineStep marker={<span />} spacing={spacing}>
        Primeiro
      </TimelineStep>
      <TimelineStep marker={<span />} spacing={spacing} last>
        Último
      </TimelineStep>
    </ol>,
  );
  const [first, last] = screen.getAllByRole("listitem");
  return [first as HTMLElement, last as HTMLElement];
}

/** A coluna do texto (o último filho do `<li>`). */
function textColumn(item: HTMLElement): HTMLElement {
  return item.lastElementChild as HTMLElement;
}

describe("TimelineStep — spacing (a Solicitação, SF-E25)", () => {
  it("sem spacing é o padrão da D, classe por classe (a Passagem de turno não muda)", () => {
    const [first, last] = twoSteps();

    expect(first.className).toBe("flex gap-3.5 pb-4");
    expect(last.className).toBe("flex gap-3.5 pb-0");
    expect(line(first)?.className).toBe(
      "mt-1 -mb-1 w-0.5 flex-1 rounded-sm bg-border",
    );
    expect(textColumn(first).className).toBe("min-w-0 flex-1 pt-0.5");
    expect(textColumn(last).className).toBe("min-w-0 flex-1 pt-0.5");
    expect(line(last)).toBeNull();
  });

  it('spacing="default" é igual a não passar spacing', () => {
    const [explicitFirst, explicitLast] = twoSteps("default");

    expect(explicitFirst.className).toBe("flex gap-3.5 pb-4");
    expect(explicitLast.className).toBe("flex gap-3.5 pb-0");
    expect(textColumn(explicitFirst).className).toBe("min-w-0 flex-1 pt-0.5");
    expect(line(explicitFirst)?.className).toBe(
      "mt-1 -mb-1 w-0.5 flex-1 rounded-sm bg-border",
    );
  });

  it("as chamadas da Passagem de turno (Entrega e Correções) seguem iguais, com o className delas", () => {
    render(
      <ol>
        <TimelineStep marker={<span />} className="gap-3 pb-[18px]">
          Entrega
        </TimelineStep>
        <TimelineStep marker={<span />} className="gap-3 pb-[18px]" last>
          Recebimento
        </TimelineStep>
        <TimelineStep marker={<span />} className="gap-3.5 pb-5">
          Correção
        </TimelineStep>
      </ol>,
    );

    const [delivery, receipt, correction] = screen.getAllByRole("listitem");
    expect(delivery).toHaveClass("gap-3", "pb-[18px]");
    expect(delivery).not.toHaveClass("gap-3.5", "pb-4");
    expect(receipt).toHaveClass("gap-3", "pb-[18px]");
    expect(correction).toHaveClass("gap-3.5", "pb-5");
    for (const item of [delivery, receipt, correction]) {
      expect(textColumn(item as HTMLElement).className).toBe(
        "min-w-0 flex-1 pt-0.5",
      );
    }
  });

  it("request (página): o respiro mora no texto (4/0/20), o <li> não tem padding embaixo e a linha vai até o fim do passo", () => {
    const [first] = twoSteps("request");

    expect(first.className).toBe("flex gap-3.5 pb-0");
    expect(first).not.toHaveClass("pb-4");
    expect(textColumn(first).className).toBe("min-w-0 flex-1 pt-1 pb-5");
    const drawn = line(first);
    expect(drawn).toHaveAttribute("aria-hidden", "true");
    expect(drawn?.className).toBe(
      "my-1 min-h-3.5 w-0.5 flex-1 rounded-sm bg-border",
    );
    expect(drawn).not.toHaveClass("-mb-1");
  });

  it("request: o último passo não tem linha mas mantém os 20 de padding do texto", () => {
    const [, last] = twoSteps("request");

    expect(line(last)).toBeNull();
    expect(last).toHaveClass("pb-0");
    expect(textColumn(last).className).toBe("min-w-0 flex-1 pt-1 pb-5");
  });

  it("request-sheet (preview): texto 3/0/18 e linha de no mínimo 12", () => {
    const [first, last] = twoSteps("request-sheet");

    expect(first.className).toBe("flex gap-3.5 pb-0");
    expect(textColumn(first).className).toBe(
      "min-w-0 flex-1 pt-[3px] pb-[18px]",
    );
    expect(line(first)?.className).toBe(
      "my-1 min-h-3 w-0.5 flex-1 rounded-sm bg-border",
    );
    expect(line(last)).toBeNull();
    expect(textColumn(last)).toHaveClass("pb-[18px]");
  });

  it("o className de quem usa troca o gap sem duplicar e sem desfazer o spacing", () => {
    render(
      <ol>
        <TimelineStep marker={<span />} spacing="request" className="gap-3">
          Com gap próprio
        </TimelineStep>
      </ol>,
    );

    const item = screen.getByRole("listitem");
    expect(item).toHaveClass("gap-3", "pb-0");
    expect(item).not.toHaveClass("gap-3.5");
    expect(textColumn(item).className).toBe("min-w-0 flex-1 pt-1 pb-5");
  });

  it("200 passos (o limite da linha do tempo): 199 linhas e nenhuma no último", () => {
    render(
      <ol>
        {Array.from({ length: 200 }, (_, index) => (
          <TimelineStep
            // biome-ignore lint/suspicious/noArrayIndexKey: lista fixa do teste
            key={index}
            marker={<span />}
            spacing="request"
            last={index === 199}
          >
            {`Passo ${index + 1}`}
          </TimelineStep>
        ))}
      </ol>,
    );

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(200);
    expect(
      document.querySelectorAll('[data-slot="timeline-line"]'),
    ).toHaveLength(199);
    expect(line(items[199] as HTMLElement)).toBeNull();
    expect(
      within(items[199] as HTMLElement).getByText("Passo 200"),
    ).toBeInTheDocument();
  });

  it("texto longo sem espaço continua dentro da coluna (min-w-0) nas duas peles", () => {
    const long = "a".repeat(300);
    for (const spacing of ["request", "request-sheet"] as const) {
      const { unmount } = render(
        <ol>
          <TimelineStep marker={<span />} spacing={spacing}>
            {long}
          </TimelineStep>
        </ol>,
      );
      expect(screen.getByText(long)).toHaveClass("min-w-0", "flex-1");
      unmount();
    }
  });
});
