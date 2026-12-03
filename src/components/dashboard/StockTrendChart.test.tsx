import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { StockPoint } from "@/features/dashboard/types";
import { StockTrendChart, type StockTrendChartProps } from "./StockTrendChart";

const POINTS: StockPoint[] = [
  { date: "2026-11-18", quantity: 40 },
  { date: "2026-11-19", quantity: null },
  { date: "2026-11-20", quantity: 1234 },
];

const LAST = {
  quantity: 1234,
  unit: "rolos",
  operationalDate: "2026-11-20",
  shiftName: "Tarde",
  href: "/passagens/11111111-1111-4111-8111-111111111111",
};

function props(
  overrides: Partial<StockTrendChartProps> = {},
): StockTrendChartProps {
  return {
    label: "Stretch",
    unit: "rolos",
    points: POINTS,
    average: 637,
    last: LAST,
    beforePeriod: false,
    ...overrides,
  };
}

let errorSpy: ReturnType<typeof vi.spyOn>;
let warnSpy: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  errorSpy = vi.spyOn(console, "error");
  warnSpy = vi.spyOn(console, "warn");
});
afterEach(() => {
  expect(errorSpy).not.toHaveBeenCalled();
  expect(warnSpy).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

/** O jsdom não tem layout: o gráfico passa a medir 300px a partir da esquerda da janela. */
function sizeSlider(slider: HTMLElement) {
  vi.spyOn(slider, "getBoundingClientRect").mockReturnValue({
    left: 0,
    right: 300,
    top: 0,
    bottom: 132,
    width: 300,
    height: 132,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
}

describe("StockTrendChart", () => {
  it("a tabela sr-only tem um dia por linha, 'sem contagem' e a unidade no cabeçalho", () => {
    render(<StockTrendChart {...props()} />);
    const table = screen.getByRole("table", { name: "Stretch por dia" });
    expect(
      within(table).getByRole("columnheader", { name: "Dia" }),
    ).toBeInTheDocument();
    expect(
      within(table).getByRole("columnheader", { name: "Contagem (rolos)" }),
    ).toBeInTheDocument();
    const rows = within(table).getAllByRole("row");
    // cabeçalho + 3 dias
    expect(rows).toHaveLength(4);
    expect(within(rows[1]).getByText("18/11/2026")).toBeInTheDocument();
    expect(within(rows[1]).getByText("40")).toBeInTheDocument();
    expect(within(rows[2]).getByText("sem contagem")).toBeInTheDocument();
    expect(within(rows[3]).getByText("1.234")).toBeInTheDocument();
  });

  it("em repouso: a última contagem é o link da passagem, com data, turno e a primeira e a última data do gráfico", () => {
    render(<StockTrendChart {...props()} />);
    expect(screen.getByRole("link", { name: "1.234 rolos" })).toHaveAttribute(
      "href",
      LAST.href,
    );
    expect(
      screen.getByText("Contado em 20/11/2026, Tarde"),
    ).toBeInTheDocument();
    expect(screen.getByText("18/11")).toBeInTheDocument();
    expect(screen.getByText("20/11")).toBeInTheDocument();
    expect(
      screen.getByRole("slider", { name: /Stretch por dia/ }),
    ).toHaveAttribute("aria-valuetext", "Última contagem: 1.234 rolos");
  });

  it("a legenda diz quando a última contagem é anterior ao período", () => {
    render(<StockTrendChart {...props({ beforePeriod: true })} />);
    expect(
      screen.getByText("Contado em 20/11/2026, Tarde · antes do período"),
    ).toBeInTheDocument();
  });

  it("a média aparece como 'Média N' com uma casa decimal (0,4 não vira 'Média 0') e também em texto para o leitor de tela", () => {
    const { unmount } = render(
      <StockTrendChart {...props({ average: 42.6 })} />,
    );
    expect(screen.getByText("Média 42,6")).toBeInTheDocument();
    expect(
      screen.getByText("Média das contagens do período: 42,6 rolos."),
    ).toBeInTheDocument();
    unmount();
    const small = render(<StockTrendChart {...props({ average: 0.4 })} />);
    expect(screen.getByText("Média 0,4")).toBeInTheDocument();
    small.unmount();
    render(<StockTrendChart {...props({ average: 1234 })} />);
    expect(screen.getByText("Média 1.234")).toBeInTheDocument();
  });

  it("sem média (nenhum dia contado no período) não mostra o rótulo da média", () => {
    render(<StockTrendChart {...props({ average: null })} />);
    expect(screen.queryByText(/^Média \d/)).not.toBeInTheDocument();
  });

  it("setas, Home e End leem um dia por vez; o dia sem contagem vira '—'; Escape volta à última contagem", async () => {
    const user = userEvent.setup();
    render(<StockTrendChart {...props()} />);
    const slider = screen.getByRole("slider");
    slider.focus();

    await user.keyboard("{ArrowLeft}");
    // O dia sem contagem: o número vira "—" e a legenda diz o dia.
    expect(slider).toHaveAttribute(
      "aria-valuetext",
      "19/11/2026: sem contagem",
    );
    expect(screen.getByText("—")).toBeInTheDocument();
    expect(screen.getByText("19/11/2026 · sem contagem")).toBeInTheDocument();
    // Lendo um dia, o número deixa de ser o link da última contagem.
    expect(screen.queryByRole("link")).not.toBeInTheDocument();

    await user.keyboard("{ArrowLeft}");
    expect(slider).toHaveAttribute("aria-valuetext", "18/11/2026: 40 rolos");
    expect(screen.getByText("40", { selector: "span" })).toBeInTheDocument();
    expect(
      screen.getByText("18/11/2026", { selector: "span" }),
    ).toBeInTheDocument();

    // Nas pontas a leitura para: nem passa do primeiro dia.
    await user.keyboard("{ArrowLeft}");
    expect(slider).toHaveAttribute("aria-valuetext", "18/11/2026: 40 rolos");

    await user.keyboard("{End}");
    expect(slider).toHaveAttribute("aria-valuetext", "20/11/2026: 1.234 rolos");
    await user.keyboard("{Home}");
    expect(slider).toHaveAttribute("aria-valuetext", "18/11/2026: 40 rolos");

    await user.keyboard("{Escape}");
    expect(slider).toHaveAttribute(
      "aria-valuetext",
      "Última contagem: 1.234 rolos",
    );
    expect(screen.getByRole("link", { name: "1.234 rolos" })).toHaveAttribute(
      "href",
      LAST.href,
    );
    expect(
      screen.getByText("Contado em 20/11/2026, Tarde"),
    ).toBeInTheDocument();
  });

  it("uma tecla que não é de leitura não mexe no gráfico", async () => {
    const user = userEvent.setup();
    render(<StockTrendChart {...props()} />);
    const slider = screen.getByRole("slider");
    slider.focus();
    await user.keyboard("a");
    expect(slider).toHaveAttribute(
      "aria-valuetext",
      "Última contagem: 1.234 rolos",
    );
  });

  it("sair do gráfico com o Tab encerra a leitura", async () => {
    const user = userEvent.setup();
    render(<StockTrendChart {...props()} />);
    const slider = screen.getByRole("slider");
    slider.focus();
    await user.keyboard("{Home}");
    expect(slider).toHaveAttribute("aria-valuetext", "18/11/2026: 40 rolos");
    await user.tab();
    expect(slider).toHaveAttribute(
      "aria-valuetext",
      "Última contagem: 1.234 rolos",
    );
  });

  it("o mouse lê o dia sob o ponteiro e sair do gráfico volta à última contagem", () => {
    render(<StockTrendChart {...props()} />);
    const slider = screen.getByRole("slider");
    sizeSlider(slider);

    // 300px em três dias: cada dia ocupa 100px.
    fireEvent.pointerMove(slider, { clientX: 20, pointerType: "mouse" });
    expect(slider).toHaveAttribute("aria-valuetext", "18/11/2026: 40 rolos");
    fireEvent.pointerMove(slider, { clientX: 150, pointerType: "mouse" });
    expect(slider).toHaveAttribute(
      "aria-valuetext",
      "19/11/2026: sem contagem",
    );
    // Além da borda direita continua no último dia.
    fireEvent.pointerMove(slider, { clientX: 999, pointerType: "mouse" });
    expect(slider).toHaveAttribute("aria-valuetext", "20/11/2026: 1.234 rolos");

    fireEvent.pointerLeave(slider, { pointerType: "mouse" });
    expect(slider).toHaveAttribute(
      "aria-valuetext",
      "Última contagem: 1.234 rolos",
    );
  });

  it("o toque lê enquanto o dedo está na tela e solta ao levantar", () => {
    render(<StockTrendChart {...props()} />);
    const slider = screen.getByRole("slider");
    sizeSlider(slider);

    fireEvent.pointerDown(slider, { clientX: 20, pointerType: "touch" });
    expect(slider).toHaveAttribute("aria-valuetext", "18/11/2026: 40 rolos");
    fireEvent.pointerMove(slider, { clientX: 290, pointerType: "touch" });
    expect(slider).toHaveAttribute("aria-valuetext", "20/11/2026: 1.234 rolos");
    fireEvent.pointerUp(slider, { pointerType: "touch" });
    expect(slider).toHaveAttribute(
      "aria-valuetext",
      "Última contagem: 1.234 rolos",
    );
  });

  it("o clique do mouse não prende a leitura (só o toque solta ao levantar, o mouse solta ao sair)", () => {
    render(<StockTrendChart {...props()} />);
    const slider = screen.getByRole("slider");
    sizeSlider(slider);

    fireEvent.pointerMove(slider, { clientX: 20, pointerType: "mouse" });
    fireEvent.pointerDown(slider, { clientX: 20, pointerType: "mouse" });
    fireEvent.pointerUp(slider, { pointerType: "mouse" });
    expect(slider).toHaveAttribute("aria-valuetext", "18/11/2026: 40 rolos");
  });

  it("a escala tem o maior valor contado e a unidade acima das barras", () => {
    render(<StockTrendChart {...props()} />);
    // O maior valor contado é 1.234; a escala não some ao ler um dia.
    expect(screen.getByText("1.234 rolos")).toBeInTheDocument();
  });

  it("o nome do gráfico concorda com o número de dias (1 dia, 3 dias)", () => {
    const { unmount } = render(<StockTrendChart {...props()} />);
    expect(screen.getByRole("slider")).toHaveAccessibleName(
      "Stretch por dia, 3 dias. Use as setas para ler cada dia.",
    );
    unmount();
    render(
      <StockTrendChart
        {...props({ points: [{ date: "2026-11-20", quantity: 7 }] })}
      />,
    );
    expect(screen.getByRole("slider")).toHaveAccessibleName(
      "Stretch por dia, 1 dia. Use as setas para ler cada dia.",
    );
  });

  it.each([
    14, 15, 45, 46, 93,
  ])("período de %i dias: uma barra por dia e a leitura alcança o último dia", (days) => {
    const points: StockPoint[] = Array.from({ length: days }, (_, i) => ({
      date: new Date(Date.UTC(2026, 7, 1 + i)).toISOString().slice(0, 10),
      quantity: i % 5 === 3 ? null : i + 1,
    }));
    render(
      <StockTrendChart
        {...props({
          points,
          average: null,
          last: { ...LAST, quantity: days },
        })}
      />,
    );
    const slider = screen.getByRole("slider");
    // Sem a média, os filhos diretos do gráfico são só as barras e os traços dos dias sem contagem.
    expect(slider.querySelectorAll(":scope > span")).toHaveLength(days);
    expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(
      days + 1,
    );
    sizeSlider(slider);
    fireEvent.pointerMove(slider, { clientX: 299, pointerType: "mouse" });
    expect(slider).toHaveAttribute("aria-valuenow", String(days));
    fireEvent.pointerMove(slider, { clientX: 0, pointerType: "mouse" });
    expect(slider).toHaveAttribute("aria-valuenow", "1");
  });

  it("um dia só (período de 1 dia) renderiza, com uma data no rodapé", () => {
    render(
      <StockTrendChart
        {...props({
          points: [{ date: "2026-11-20", quantity: 7 }],
          average: 7,
          last: { ...LAST, quantity: 7 },
        })}
      />,
    );
    expect(screen.getByRole("slider")).toHaveAttribute("aria-valuemax", "1");
    expect(screen.getAllByText("20/11")).toHaveLength(1);
    expect(
      screen
        .getAllByRole("row")
        .filter((row) => row.textContent?.includes("7")),
    ).toHaveLength(1);
  });

  it("sem nenhuma contagem no período: texto de vazio, sem gráfico nem tabela", () => {
    render(
      <StockTrendChart
        {...props({
          points: POINTS.map((point) => ({ ...point, quantity: null })),
          average: null,
          last: null,
        })}
      />,
    );
    expect(screen.getByText("Sem contagem")).toBeInTheDocument();
    expect(screen.getByText("Sem contagem no período.")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("contagem de antes do período: o número e o link ficam, o gráfico não", () => {
    render(
      <StockTrendChart
        {...props({
          points: POINTS.map((point) => ({ ...point, quantity: null })),
          average: null,
          beforePeriod: true,
        })}
      />,
    );
    expect(screen.getByRole("link", { name: "1.234 rolos" })).toHaveAttribute(
      "href",
      LAST.href,
    );
    expect(screen.getByText("Sem contagem no período.")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });

  it("não gera nenhum id (o gráfico hidrata igual ao HTML do servidor)", () => {
    const { container } = render(<StockTrendChart {...props()} />);
    expect(container.querySelectorAll("[id]")).toHaveLength(0);
  });
});
