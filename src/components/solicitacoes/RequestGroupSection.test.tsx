import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { toGroupView } from "@/features/requests/boardMove";
import { requestGroups, requestListItem } from "../../../test/requestCards";
import { RequestGroupSection } from "./RequestGroupSection";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));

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
      group={group}
      variant="column"
      moreHref={null}
      note={null}
      className="flex flex-col gap-2"
      renderRow={renderRow}
      {...props}
    />,
  );
  return { renderRow, group };
}

describe("RequestGroupSection", () => {
  it("é uma região com o nome do status, o ícone e a contagem do servidor", () => {
    setup({}, groupOf(2, 7));

    const region = screen.getByRole("region", { name: "Solicitada" });
    expect(within(region).getByRole("heading", { level: 2 })).toHaveTextContent(
      "Solicitada",
    );
    expect(region.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    const total = within(region).getByText("7");
    expect(total).toHaveClass("tabular-nums");
    expect(within(region).getByText("solicitações")).toHaveClass("sr-only");
  });

  it("a contagem lida em voz alta é só `7 solicitações`, sem outro dígito no meio", () => {
    setup({}, groupOf(1, 7));

    const region = screen.getByRole("region", { name: "Solicitada" });
    expect(region.querySelector("header")).toHaveTextContent(
      /^Solicitada7 solicitações$/,
    );
  });

  it("o círculo do cabeçalho é o de 24 com o desenho de hoje (StatusCircle)", () => {
    setup({}, groupOf(1));

    const heading = screen.getByRole("heading", { level: 2 });
    const circle = heading.querySelector("span");
    expect(circle).toHaveClass(
      "flex",
      "size-6",
      "items-center",
      "justify-center",
      "rounded-full",
      "bg-accent",
    );
    expect(circle?.querySelector("svg")).toHaveClass("size-3.5");
    expect(heading).toHaveAccessibleName("Solicitada");
  });

  it("chama renderRow uma vez por linha, na ordem, e põe o resultado numa lista", () => {
    const { renderRow, group } = setup({}, groupOf(3));

    expect(renderRow).toHaveBeenCalledTimes(3);
    expect(renderRow.mock.calls.map(([row]) => row.id)).toEqual(
      group.rows.map((row) => row.id),
    );
    const list = screen.getByRole("list");
    expect(within(list).getAllByTestId("linha")).toHaveLength(3);
  });

  it("grupo vazio diz uma linha, sem lista e sem chamar renderRow", () => {
    const { renderRow } = setup({}, groupOf(0));

    expect(screen.getByText("Nenhuma solicitação.")).toBeInTheDocument();
    expect(screen.queryByRole("list")).toBeNull();
    expect(renderRow).not.toHaveBeenCalled();
  });

  it("mostra a nota quando há e some sem ela", () => {
    setup({ note: "Últimos 30 dias" });

    expect(screen.getByText("Últimos 30 dias")).toHaveClass("text-xs");
  });

  it("sem nota não desenha parágrafo", () => {
    setup({ note: null });

    const region = screen.getByRole("region", { name: "Solicitada" });
    expect(region.querySelector("p")).toBeNull();
  });

  it("Carregar mais só com moreHref, com quantas linhas aparecem", () => {
    setup({ moreHref: null }, groupOf(2, 45));
    expect(screen.queryByRole("button", { name: "Carregar mais" })).toBeNull();
  });

  it("com moreHref mostra Carregar mais e `2 de 45`", () => {
    setup({ moreHref: "/solicitacoes?mais_solicitada=40" }, groupOf(2, 45));

    expect(
      screen.getByRole("button", { name: "Carregar mais" }),
    ).toBeInTheDocument();
    expect(screen.getByText("2 de 45")).toBeInTheDocument();
  });

  it("className vai para a <section>", () => {
    setup({ className: "flex flex-col gap-2 classe-do-chamador" });

    expect(screen.getByRole("region", { name: "Solicitada" })).toHaveClass(
      "classe-do-chamador",
    );
  });

  it("duas seções no mesmo documento não repetem o id do título", () => {
    render(
      <>
        <RequestGroupSection
          group={groupOf(1)}
          variant="column"
          moreHref={null}
          note={null}
          className="a"
          renderRow={(row) => <li key={row.id}>{row.description}</li>}
        />
        <RequestGroupSection
          group={groupOf(1)}
          variant="list"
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

  it.each([
    "column",
    "list",
  ] as const)("variant %s é gravada em data-variant na <section>", (variant) => {
    setup({ variant });

    expect(screen.getByRole("region", { name: "Solicitada" })).toHaveAttribute(
      "data-variant",
      variant,
    );
  });

  it("as duas variantes têm o mesmo HTML por dentro (só o data-variant da <section> muda)", () => {
    const strip = (html: string) => html.replace(/ id="[^"]*"/g, "");
    const group = groupOf(2, 45);
    const html = (variant: "column" | "list") => {
      const { container, unmount } = render(
        <RequestGroupSection
          group={group}
          variant={variant}
          moreHref="/solicitacoes?mais_solicitada=40"
          note="Últimos 30 dias"
          className="flex flex-col gap-2"
          renderRow={(row) => <li key={row.id}>{row.description}</li>}
        />,
      );
      const inner = strip(container.querySelector("section")?.innerHTML ?? "");
      unmount();
      return inner;
    };

    expect(html("list")).toBe(html("column"));
  });

  it("a variante vale também para o grupo vazio e com className do chamador", () => {
    setup({ variant: "list", className: "classe-do-chamador" }, groupOf(0));

    const region = screen.getByRole("region", { name: "Solicitada" });
    expect(region).toHaveAttribute("data-variant", "list");
    expect(region).toHaveClass("classe-do-chamador");
    expect(screen.getByText("Nenhuma solicitação.")).toBeInTheDocument();
  });
});
