import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { toGroupView } from "@/features/requests/boardMove";
import type { RequestStatus } from "@/features/requests/types";
import { requestGroups, requestListItem } from "../../../test/requestCards";
import { RequestGroupSection } from "./RequestGroupSection";
import { RequestListGroup } from "./RequestListGroup";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));
// O desenho do círculo é da Task 9; aqui só importa o que o grupo pede dele.
vi.mock("./StatusCircle", () => ({
  StatusCircle: (props: {
    status: string;
    size?: number;
    neutral?: string;
  }) => (
    <span
      data-testid="status-circle"
      data-status={props.status}
      data-size={props.size}
      data-neutral={props.neutral}
    />
  ),
}));

function groupOf(
  rowCount: number,
  total = rowCount,
  status: RequestStatus = "requested",
) {
  const rows = Array.from({ length: rowCount }, () =>
    requestListItem({ status }),
  );
  return toGroupView(requestGroups(rows, { [status]: total }))[status];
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
      variant="list"
      group={group}
      moreHref={null}
      note={null}
      className="flex flex-col gap-3"
      renderRow={renderRow}
      {...props}
    />,
  );
  return { renderRow, group };
}

const region = (name = "Solicitada") => screen.getByRole("region", { name });

describe("RequestListGroup (RequestGroupSection variant list)", () => {
  it("é uma região com o nome do status, marcada como variante da Lista", () => {
    setup();

    expect(region()).toHaveAttribute("data-variant", "list");
    expect(
      within(region()).getByRole("heading", { level: 2 }),
    ).toHaveTextContent("Solicitada");
  });

  it("a variante column continua a de antes: sem o desenho da Lista", () => {
    render(
      <RequestGroupSection
        variant="column"
        group={groupOf(1)}
        moreHref={null}
        note={null}
        className="flex flex-col gap-2"
        renderRow={(row) => <li key={row.id}>{row.description}</li>}
      />,
    );

    expect(region()).toHaveAttribute("data-variant", "column");
    expect(screen.getByTestId("status-circle")).toHaveAttribute(
      "data-size",
      "28",
    );
    expect(within(region()).getByRole("list")).not.toHaveClass(
      "rounded-[28px]",
    );
  });

  it("o círculo do status é o de 30 com o neutro em --card", () => {
    setup({}, groupOf(1, 1, "cancelled"));

    const circle = screen.getByTestId("status-circle");
    expect(circle).toHaveAttribute("data-status", "cancelled");
    expect(circle).toHaveAttribute("data-size", "30");
    expect(circle).toHaveAttribute("data-neutral", "card");
  });

  it("o total do servidor é mono com tabular-nums e só leitor de tela ouve `solicitações`", () => {
    setup({}, groupOf(2, 7));

    const total = within(region()).getByText("7");
    expect(total).toHaveClass("font-mono", "tabular-nums");
    expect(within(region()).getByText("solicitações")).toHaveClass("sr-only");
    expect(region().querySelector("header")).toHaveTextContent(
      /^Solicitada7 solicitações$/,
    );
  });

  it("total zero aparece como 0, nunca em branco", () => {
    setup({}, groupOf(0));

    expect(region().querySelector("header")).toHaveTextContent(
      /^Solicitada0 solicitações$/,
    );
  });

  it("a nota vai no cabeçalho, à direita; sem nota o cabeçalho não ganha nada", () => {
    const { rerender } = render(
      <RequestGroupSection
        variant="list"
        group={groupOf(1)}
        moreHref={null}
        note="Últimos 30 dias"
        className="flex flex-col gap-3"
        renderRow={(row) => <li key={row.id}>{row.description}</li>}
      />,
    );
    const note = within(region()).getByText("Últimos 30 dias");
    expect(note.closest("header")).not.toBeNull();
    expect(note).toHaveClass("ml-auto", "font-mono");

    rerender(
      <RequestGroupSection
        variant="list"
        group={groupOf(1)}
        moreHref={null}
        note={null}
        className="flex flex-col gap-3"
        renderRow={(row) => <li key={row.id}>{row.description}</li>}
      />,
    );
    expect(screen.queryByText("Últimos 30 dias")).toBeNull();
  });

  it("as linhas vão num cartão: uma lista com raio de 28 sobre --card", () => {
    const { renderRow, group } = setup({}, groupOf(3));

    expect(renderRow).toHaveBeenCalledTimes(3);
    expect(renderRow.mock.calls.map(([row]) => row.id)).toEqual(
      group.rows.map((row) => row.id),
    );
    const list = within(region()).getByRole("list");
    expect(list).toHaveClass("bg-card", "rounded-[28px]");
    expect(within(list).getAllByTestId("linha")).toHaveLength(3);
  });

  it("grupo vazio: bloco tracejado com uma frase, sem lista e sem chamar renderRow", () => {
    const { renderRow } = setup({}, groupOf(0));

    const empty = screen.getByText("Nenhuma solicitação.");
    expect(empty).toHaveClass("border-dashed", "rounded-[24px]");
    expect(screen.queryByRole("list")).toBeNull();
    expect(renderRow).not.toHaveBeenCalled();
  });

  it("Carregar mais só com moreHref, à esquerda e com `2 de 45` ao lado", () => {
    setup({ moreHref: null }, groupOf(2, 45));
    expect(screen.queryByRole("button", { name: "Carregar mais" })).toBeNull();
  });

  it("com moreHref o botão e o contador ficam numa linha, à esquerda", () => {
    setup({ moreHref: "/solicitacoes?mais_solicitada=40" }, groupOf(2, 45));

    const button = screen.getByRole("button", { name: "Carregar mais" });
    expect(button.closest("div")).toHaveClass("flex-row");
    expect(screen.getByText("2 de 45")).toBeInTheDocument();
  });

  it("className vai para a <section>", () => {
    setup({ className: "flex flex-col gap-3 classe-do-chamador" });

    expect(region()).toHaveClass("classe-do-chamador");
  });

  it("duas seções no mesmo documento não repetem o id do título", () => {
    render(
      <>
        <RequestGroupSection
          variant="list"
          group={groupOf(1)}
          moreHref={null}
          note={null}
          className="a"
          renderRow={(row) => <li key={row.id}>{row.description}</li>}
        />
        <RequestGroupSection
          variant="list"
          group={groupOf(1)}
          moreHref={null}
          note={null}
          className="b"
          renderRow={(row) => <li key={row.id}>{row.description}</li>}
        />
      </>,
    );

    const headings = screen.getAllByRole("heading", { level: 2 });
    expect(headings[0]?.id).not.toBe("");
    expect(headings[0]?.id).not.toBe(headings[1]?.id);
    expect(screen.getAllByRole("region", { name: "Solicitada" })).toHaveLength(
      2,
    );
  });

  it("usado direto, o headingId que vem de fora nomeia a região", () => {
    render(
      <RequestListGroup
        headingId="titulo-fixo"
        group={groupOf(1)}
        moreHref={null}
        note={null}
        className="flex flex-col gap-3"
        renderRow={(row) => <li key={row.id}>{row.description}</li>}
      />,
    );

    expect(region()).toHaveAttribute("aria-labelledby", "titulo-fixo");
    expect(screen.getByRole("heading", { level: 2 })).toHaveAttribute(
      "id",
      "titulo-fixo",
    );
  });
});
