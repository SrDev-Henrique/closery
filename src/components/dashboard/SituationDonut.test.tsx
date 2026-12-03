import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  type DonutSlice,
  SituationDonut,
  type SituationDonutProps,
} from "./SituationDonut";

const LEGEND = "Legenda da situação das passagens";

const SLICES: DonutSlice[] = [
  {
    key: "confirmed",
    label: "Confirmadas",
    value: 1200,
    href: "/passagens?situacao=confirmada",
    strokeClass: "stroke-success-foreground",
    dotClass: "bg-success-foreground",
  },
  {
    key: "awaiting",
    label: "Aguardando recebimento",
    value: 300,
    href: "/passagens?situacao=aguardando",
    strokeClass: "stroke-info-foreground",
    dotClass: "bg-info-foreground",
  },
  {
    key: "unconfirmed",
    label: "Não confirmadas",
    value: 40,
    href: "/passagens?situacao=nao-confirmada",
    strokeClass: "stroke-warning-foreground",
    dotClass: "bg-warning-foreground",
  },
  {
    key: "missing",
    label: "Sem passagem",
    value: 0,
    href: "/passagens?situacao=sem-passagem",
    strokeClass: "stroke-muted-foreground",
    dotClass: "bg-muted-foreground",
  },
];

function donut(
  overrides: Partial<SituationDonutProps> = {},
): SituationDonutProps {
  return {
    title: "Situação das passagens",
    legendLabel: LEGEND,
    total: 1540,
    totalHref: "/passagens",
    slices: SLICES,
    emptyText: "Nenhum turno encerrado no período.",
    ...overrides,
  };
}

const emptySlices = SLICES.map((slice) => ({ ...slice, value: 0 }));

/** O centro do donut: o `<output>`, de papel `status`. */
const center = () => screen.getByRole("status");

const legendLink = (name: RegExp | string) =>
  within(screen.getByRole("list", { name: LEGEND })).getByRole("link", {
    name,
  });

/** Os arcos são decoração (`aria-hidden`, sem papel): o `data-slice` é como o teste os acha. */
const arcOf = (container: HTMLElement, key: string) => {
  const path = container.querySelector(`path[data-slice="${key}"]`);
  if (!path) {
    throw new Error(`sem arco para ${key}`);
  }
  return path;
};

let errorSpy: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  errorSpy = vi.spyOn(console, "error");
});
afterEach(() => {
  expect(errorSpy).not.toHaveBeenCalled();
  errorSpy.mockRestore();
  vi.restoreAllMocks();
});

describe("SituationDonut", () => {
  it("a legenda lista as quatro situações, inclusive a zerada, cada uma com link e número exato", () => {
    render(<SituationDonut {...donut()} />);
    const links = within(
      screen.getByRole("list", { name: LEGEND }),
    ).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual(
      SLICES.map((slice) => slice.href),
    );
    expect(legendLink("Confirmadas: 1.200 (78%)")).toBeInTheDocument();
    expect(legendLink("Sem passagem: 0 (0%)")).toBeInTheDocument();
  });

  it("em repouso o centro mostra o total do servidor, sem fatia nenhuma ativa", () => {
    render(<SituationDonut {...donut()} />);
    expect(center()).toHaveTextContent("1.540");
    expect(center()).toHaveTextContent("Passagens");
    expect(center()).not.toHaveTextContent("do total");
  });

  it("o donut não soma as fatias: usa o total que o servidor mandou", async () => {
    const user = userEvent.setup();
    render(<SituationDonut {...donut({ total: 2000 })} />);
    expect(center()).toHaveTextContent("2.000");
    await user.hover(legendLink(/Confirmadas/));
    // 1.200 de 2.000 = 60%.
    expect(center()).toHaveTextContent("60% do total");
  });

  it("hover numa linha da legenda mostra a fatia no centro e sair volta ao repouso", async () => {
    const user = userEvent.setup();
    render(<SituationDonut {...donut()} />);
    await user.hover(legendLink(/Não confirmadas/));
    expect(center()).toHaveTextContent("40");
    expect(center()).toHaveTextContent("Não confirmadas");
    expect(center()).toHaveTextContent("3% do total");
    expect(center()).not.toHaveTextContent("1.540");

    await user.unhover(legendLink(/Não confirmadas/));
    expect(center()).toHaveTextContent("1.540");
    expect(center()).not.toHaveTextContent("do total");
  });

  it("foco por teclado numa linha ativa a fatia e sair do foco volta ao repouso", async () => {
    const user = userEvent.setup();
    render(<SituationDonut {...donut()} />);
    // O primeiro Tab cai no link do total; os seguintes percorrem a legenda.
    await user.tab();
    expect(center()).toHaveTextContent("1.540");
    await user.tab();
    expect(legendLink(/Confirmadas/)).toHaveFocus();
    expect(center()).toHaveTextContent("Confirmadas");
    expect(center()).toHaveTextContent("78% do total");
    await user.tab();
    expect(legendLink(/Aguardando recebimento/)).toHaveFocus();
    expect(center()).toHaveTextContent("Aguardando recebimento");
    expect(center()).toHaveTextContent("19% do total");

    await user.tab({ shift: true });
    await user.tab({ shift: true });
    expect(screen.getByRole("link", { name: /ver a lista/ })).toHaveFocus();
    expect(center()).toHaveTextContent("1.540");
    expect(center()).not.toHaveTextContent("do total");
  });

  it("a linha da fatia ativa se marca como ativa (data-active) junto com o centro, e só ela", async () => {
    const user = userEvent.setup();
    render(<SituationDonut {...donut()} />);
    const confirmed = legendLink(/Confirmadas/);
    const awaiting = legendLink(/Aguardando recebimento/);
    const activeRows = () =>
      within(screen.getByRole("list", { name: LEGEND }))
        .getAllByRole("link")
        .filter((link) => link.getAttribute("data-active") === "true");
    expect(activeRows()).toEqual([]);

    await user.hover(awaiting);
    expect(activeRows()).toEqual([awaiting]);
    expect(center()).toHaveTextContent("Aguardando recebimento");

    await user.hover(confirmed);
    expect(activeRows()).toEqual([confirmed]);
    expect(center()).toHaveTextContent("Confirmadas");

    await user.unhover(confirmed);
    expect(activeRows()).toEqual([]);
    expect(center()).not.toHaveTextContent("do total");
  });

  it("o centro não anuncia a cada hover ou foco: o nome do link focado já traz valor, rótulo e %", () => {
    render(<SituationDonut {...donut()} />);
    expect(center()).toHaveAttribute("aria-live", "off");
  });

  it("hover num arco ativa a fatia dele e sair volta ao repouso", async () => {
    const user = userEvent.setup();
    const { container } = render(<SituationDonut {...donut()} />);
    await user.hover(arcOf(container, "awaiting"));
    expect(center()).toHaveTextContent("Aguardando recebimento");
    expect(center()).toHaveTextContent("19% do total");
    // A linha da mesma fatia é a que fica em destaque, e o arco ativo é o único engrossado.
    expect(arcOf(container, "awaiting").getAttribute("stroke-width")).not.toBe(
      arcOf(container, "confirmed").getAttribute("stroke-width"),
    );

    await user.unhover(arcOf(container, "awaiting"));
    expect(center()).toHaveTextContent("1.540");
    expect(arcOf(container, "awaiting").getAttribute("stroke-width")).toBe(
      arcOf(container, "confirmed").getAttribute("stroke-width"),
    );
  });

  it("o mouse vence o foco e, ao sair dele, a fatia do foco volta", async () => {
    const user = userEvent.setup();
    render(<SituationDonut {...donut()} />);
    await user.tab();
    await user.tab();
    expect(center()).toHaveTextContent("Confirmadas");

    await user.hover(legendLink(/Não confirmadas/));
    expect(center()).toHaveTextContent("Não confirmadas");
    await user.unhover(legendLink(/Não confirmadas/));
    expect(center()).toHaveTextContent("Confirmadas");
  });

  it("a situação zerada não tem arco, mas a linha dela ativa o centro com 0", async () => {
    const user = userEvent.setup();
    const { container } = render(<SituationDonut {...donut()} />);
    expect(container.querySelectorAll("path")).toHaveLength(3);
    expect(container.querySelector('path[data-slice="missing"]')).toBeNull();

    await user.hover(legendLink(/Sem passagem/));
    expect(center()).toHaveTextContent("Sem passagem");
    expect(center()).toHaveTextContent("0% do total");
    // Nenhum arco engrossa nem apaga: não há fatia para destacar.
    const widths = [...container.querySelectorAll("path")].map((path) =>
      path.getAttribute("stroke-width"),
    );
    expect(new Set(widths).size).toBe(1);
  });

  it("o anel é só leitura: sem controle de giro, arcos escondidos de leitor de tela e só links no Tab", async () => {
    const user = userEvent.setup();
    const { container } = render(<SituationDonut {...donut()} />);
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    // O total do cabeçalho e as quatro linhas: cinco paradas de Tab, todas links, nada além delas.
    const stops: (Element | null)[] = [];
    for (let i = 0; i < 5; i++) {
      await user.tab();
      stops.push(document.activeElement);
    }
    expect(stops.map((element) => element?.tagName)).toEqual(
      Array(5).fill("A"),
    );
    expect(new Set(stops).size).toBe(5);
    expect(
      container.querySelectorAll("a, button, input, [tabindex]"),
    ).toHaveLength(5);
  });

  it("o total do cabeçalho é um link para a lista, com nome acessível", () => {
    render(
      <SituationDonut {...donut({ totalHref: "/passagens?periodo=7" })} />,
    );
    const link = screen.getByRole("link", {
      name: "1.540 passagens: ver a lista",
    });
    expect(link).toHaveAttribute("href", "/passagens?periodo=7");
    expect(link).toHaveTextContent("1.540 passagens");
  });

  it("o link do total mantém a altura mínima de 44px abaixo de 860px (a classe é o contrato; o E2E touch-targets mede)", () => {
    render(<SituationDonut {...donut()} />);
    expect(
      screen.getByRole("link", { name: "1.540 passagens: ver a lista" }),
    ).toHaveClass("max-md:min-h-11");
  });

  it("um total de 1 fala no singular", () => {
    render(
      <SituationDonut
        {...donut({
          total: 1,
          slices: SLICES.map((slice, i) => ({
            ...slice,
            value: i === 0 ? 1 : 0,
          })),
        })}
      />,
    );
    expect(
      screen.getByRole("link", { name: "1 passagem: ver a lista" }),
    ).toHaveTextContent("1 passagem");
  });

  it("total 0: o texto de vazio no lugar do anel, o 0 como link e a legenda com os links", () => {
    render(
      <SituationDonut
        {...donut({
          total: 0,
          totalHref: "/passagens?periodo=7",
          slices: emptySlices,
        })}
      />,
    );
    expect(
      screen.getByText("Nenhum turno encerrado no período."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "0 passagens: ver a lista" }),
    ).toHaveAttribute("href", "/passagens?periodo=7");
    expect(
      within(screen.getByRole("list", { name: LEGEND })).getAllByRole("link"),
    ).toHaveLength(4);
  });

  it("uma situação só ocupa o anel inteiro e uma minúscula não gera NaN", () => {
    const { container, rerender } = render(
      <SituationDonut
        {...donut({
          total: 7,
          slices: SLICES.map((slice, i) => ({
            ...slice,
            value: i === 1 ? 7 : 0,
          })),
        })}
      />,
    );
    expect(container.querySelectorAll("path")).toHaveLength(1);
    expect(container.innerHTML).not.toContain("NaN");

    rerender(
      <SituationDonut
        {...donut({
          total: 100001,
          slices: SLICES.map((slice, i) => ({
            ...slice,
            value: [100000, 1, 0, 0][i] ?? 0,
          })),
        })}
      />,
    );
    expect(container.querySelectorAll("path")).toHaveLength(2);
    expect(container.innerHTML).not.toContain("NaN");
  });

  it("dado novo atualiza o centro e os arcos: a situação que zerou perde o arco e a linha dela mostra 0", async () => {
    const user = userEvent.setup();
    const { container, rerender } = render(<SituationDonut {...donut()} />);
    await user.hover(legendLink(/Não confirmadas/));
    expect(center()).toHaveTextContent("Não confirmadas");

    rerender(
      <SituationDonut
        {...donut({
          total: 1500,
          slices: SLICES.map((slice) =>
            slice.key === "unconfirmed" ? { ...slice, value: 0 } : slice,
          ),
        })}
      />,
    );
    expect(container.querySelectorAll("path")).toHaveLength(2);
    expect(center()).toHaveTextContent("0% do total");
  });

  it("o ícone da situação aparece na linha da legenda quando a fatia traz um", () => {
    render(
      <SituationDonut
        {...donut({
          slices: SLICES.map((slice) => ({
            ...slice,
            icon: <svg aria-hidden data-testid={`icon-${slice.key}`} />,
          })),
        })}
      />,
    );
    expect(screen.getAllByTestId(/^icon-/)).toHaveLength(4);
    expect(
      within(legendLink(/Confirmadas/)).getByTestId("icon-confirmed"),
    ).toBeInTheDocument();
  });
});
