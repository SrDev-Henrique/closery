import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { toGroupView } from "@/features/requests/boardMove";
import { requestGroups, requestListItem } from "../../../test/requestCards";
import { RequestGroupSection } from "./RequestGroupSection";

const circle = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));
// O desenho do círculo é do StatusCircle (teste próprio): aqui só se confere o que a seção pede a ele.
vi.mock("./StatusCircle", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./StatusCircle")>();
  return {
    StatusCircle: (props: Parameters<typeof actual.StatusCircle>[0]) => {
      circle(props);
      return <actual.StatusCircle {...props} />;
    },
  };
});

function groupOf(rowCount: number, total = rowCount) {
  const rows = Array.from({ length: rowCount }, () => requestListItem());
  return toGroupView(requestGroups(rows, { requested: total })).requested;
}

function setup(
  props: Partial<Parameters<typeof RequestGroupSection>[0]> = {},
  group = groupOf(2),
) {
  const renderRow = vi.fn((row: (typeof group.rows)[number]) => (
    <li key={row.id} data-testid="linha">
      {row.description}
    </li>
  ));
  render(
    <RequestGroupSection
      variant="column"
      group={group}
      moreHref={null}
      note={null}
      className="flex flex-col gap-2"
      renderRow={renderRow}
      {...props}
    />,
  );
  return { renderRow, group };
}

describe.each([
  "column",
  "list",
] as const)("RequestGroupSection (%s): o que as duas peles têm em comum", (variant) => {
  beforeEach(() => {
    circle.mockClear();
  });

  it("é uma região com o nome do status, o ícone e a contagem do servidor", () => {
    setup({ variant }, groupOf(2, 7));

    const region = screen.getByRole("region", { name: "Solicitada" });
    expect(region).toHaveAttribute("data-variant", variant);
    expect(within(region).getByRole("heading", { level: 2 })).toHaveTextContent(
      "Solicitada",
    );
    expect(region.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    const total = within(region).getByText("7");
    expect(total).toHaveClass("tabular-nums");
    expect(within(region).getByText("solicitações")).toHaveClass("sr-only");
  });

  it("a contagem lida em voz alta é só `7 solicitações`, sem outro dígito no meio", () => {
    setup({ variant }, groupOf(1, 7));

    const region = screen.getByRole("region", { name: "Solicitada" });
    expect(region.querySelector("header")).toHaveTextContent(
      /^Solicitada7 solicitações$/,
    );
  });

  it("chama renderRow uma vez por linha, na ordem, e põe o resultado numa lista", () => {
    const { renderRow, group } = setup({ variant }, groupOf(3));

    expect(renderRow).toHaveBeenCalledTimes(3);
    expect(renderRow.mock.calls.map(([row]) => row.id)).toEqual(
      group.rows.map((row) => row.id),
    );
    const list = screen.getByRole("list");
    expect(within(list).getAllByTestId("linha")).toHaveLength(3);
  });

  it("grupo vazio diz uma linha, sem lista e sem chamar renderRow", () => {
    const { renderRow } = setup({ variant }, groupOf(0));

    expect(screen.getByText("Nenhuma solicitação.")).toBeInTheDocument();
    expect(screen.queryByRole("list")).toBeNull();
    expect(renderRow).not.toHaveBeenCalled();
  });

  it("mostra a nota quando há e some sem ela", () => {
    setup({ variant, note: "Últimos 30 dias" });

    expect(screen.getByText("Últimos 30 dias")).toHaveClass("text-xs");
  });

  it("sem nota não desenha parágrafo", () => {
    setup({ variant, note: null });

    const region = screen.getByRole("region", { name: "Solicitada" });
    expect(region.querySelector("p")).toBeNull();
  });

  it("Carregar mais só com moreHref, com quantas linhas aparecem", () => {
    setup({ variant, moreHref: null }, groupOf(2, 45));
    expect(screen.queryByRole("button", { name: "Carregar mais" })).toBeNull();
  });

  it("com moreHref mostra Carregar mais e `2 de 45`", () => {
    setup(
      { variant, moreHref: "/solicitacoes?mais_solicitada=40" },
      groupOf(2, 45),
    );

    expect(
      screen.getByRole("button", { name: "Carregar mais" }),
    ).toBeInTheDocument();
    expect(screen.getByText("2 de 45")).toBeInTheDocument();
  });

  it("className vai para a <section>", () => {
    setup({ variant, className: "flex flex-col gap-2 classe-do-chamador" });

    expect(screen.getByRole("region", { name: "Solicitada" })).toHaveClass(
      "classe-do-chamador",
    );
  });

  it("duas seções no mesmo documento não repetem o id do título", () => {
    render(
      <>
        <RequestGroupSection
          variant={variant}
          group={groupOf(1)}
          moreHref={null}
          note={null}
          className="a"
          renderRow={(row) => <li key={row.id}>{row.description}</li>}
        />
        <RequestGroupSection
          variant={variant}
          group={groupOf(1)}
          moreHref={null}
          note={null}
          className="b"
          renderRow={(row) => <li key={row.id}>{row.description}</li>}
        />
      </>,
    );

    const headings = screen.getAllByRole("heading", { level: 2 });
    expect(headings).toHaveLength(2);
    expect(headings[0]?.id).not.toBe("");
    expect(headings[0]?.id).not.toBe(headings[1]?.id);
    expect(screen.getAllByRole("region", { name: "Solicitada" })).toHaveLength(
      2,
    );
  });
});

describe("RequestGroupSection: a pele da coluna do Quadro", () => {
  beforeEach(() => {
    circle.mockClear();
  });

  it("pede ao StatusCircle o tamanho 28 e o neutro da Solicitada em --card", () => {
    setup({ variant: "column" });

    expect(circle).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "requested",
        size: 28,
        neutral: "card",
      }),
    );
  });

  it("o total é uma pílula --card de 26, mono, e o `sr-only` continua", () => {
    setup({ variant: "column" }, groupOf(2, 7));

    const total = screen.getByText("7");
    expect(total).toHaveClass(
      "h-[26px]",
      "rounded-full",
      "bg-card",
      "font-mono",
      "tabular-nums",
    );
    expect(within(total).getByText("solicitações")).toHaveClass("sr-only");
  });

  it("o título é Satoshi 700 de 17 com o tracking de -0.01em", () => {
    setup({ variant: "column" });

    expect(screen.getByRole("heading", { level: 2 })).toHaveClass(
      "font-heading",
      "text-[17px]",
      "font-bold",
      "tracking-[-0.01em]",
    );
  });

  it("a nota alinha com o texto do título: mono 12 e 46 de padding à esquerda", () => {
    setup({ variant: "column", note: "Últimos 30 dias" });

    expect(screen.getByText("Últimos 30 dias")).toHaveClass(
      "font-mono",
      "text-xs",
      "pl-[46px]",
    );
  });

  it("a coluna vazia é o bloco tracejado (1,5px, raio 22), não uma linha solta", () => {
    setup({ variant: "column" }, groupOf(0));

    expect(screen.getByText("Nenhuma solicitação.")).toHaveClass(
      "border-dashed",
      "border-[1.5px]",
      "rounded-[22px]",
      "text-center",
    );
  });

  it("Carregar mais usa a pele da coluna (botão no cartão, contador mono)", () => {
    setup(
      { variant: "column", moreHref: "/solicitacoes?mais_solicitada=40" },
      groupOf(2, 45),
    );

    expect(screen.getByRole("button", { name: "Carregar mais" })).toHaveClass(
      "h-11",
      "bg-card",
    );
    expect(screen.getByText("2 de 45")).toHaveClass("font-mono");
  });
});

describe("RequestGroupSection: a pele da lista (não muda até a Task 16)", () => {
  beforeEach(() => {
    circle.mockClear();
  });

  it("o círculo continua de 24 e neutro em accent", () => {
    setup({ variant: "list" });

    expect(circle).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "requested",
        size: 24,
        neutral: "accent",
      }),
    );
  });

  it("total em text-sm, vazio sem bloco tracejado e Carregar mais de contorno", () => {
    setup(
      { variant: "list", moreHref: "/solicitacoes?mais_solicitada=40" },
      groupOf(0, 45),
    );

    expect(screen.getByText("45")).toHaveClass("text-sm");
    expect(screen.getByText("Nenhuma solicitação.").className).not.toContain(
      "border-dashed",
    );
    expect(screen.getByRole("button", { name: "Carregar mais" })).toHaveClass(
      "border-input",
    );
  });
});

describe("RequestGroupSection: sectionProps (o alvo do arrasto)", () => {
  it("espalha na <section> os eventos e o data-drop que o chamador manda", () => {
    const onDragOver = vi.fn();
    setup({
      variant: "column",
      sectionProps: { onDragOver, "data-drop": "valid" },
    });

    const region = screen.getByRole("region", { name: "Solicitada" });
    expect(region).toHaveAttribute("data-drop", "valid");
    fireEvent.dragOver(region);
    expect(onDragOver).toHaveBeenCalledTimes(1);
  });

  it("sem sectionProps a <section> não ganha data-drop", () => {
    setup({ variant: "column" });

    expect(
      screen.getByRole("region", { name: "Solicitada" }),
    ).not.toHaveAttribute("data-drop");
  });
});
