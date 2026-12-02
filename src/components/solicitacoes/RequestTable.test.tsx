import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { OPERATION_PAGE_SIZE, type Page } from "@/features/admin/pagination";
import type { RequestListItem } from "@/features/requests/types";
import { SECTOR_COLOR_BG, SECTOR_COLORS } from "@/features/sectors/colors";
import { requestListItem } from "../../../test/requestCards";
import { RequestTable } from "./RequestTable";

// A paginação numerada é uma ilha de cliente: usa o roteador para trocar de página.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

// avatarTilt(ROW_ID) = "3.9deg".
const ROW_ID = "33333333-3333-4333-8333-333333333333";
const CREATOR_ID = "11111111-1111-4111-8111-111111111111";

function item(overrides: Partial<RequestListItem> = {}): RequestListItem {
  return requestListItem({ createdById: CREATOR_ID, ...overrides });
}

function page(
  rows: RequestListItem[],
  overrides: Partial<Page<RequestListItem>> = {},
): Page<RequestListItem> {
  return {
    rows,
    total: rows.length,
    page: 1,
    pageCount: 1,
    pageSize: OPERATION_PAGE_SIZE,
    ...overrides,
  };
}

function setup(
  data: Page<RequestListItem>,
  props: Partial<Parameters<typeof RequestTable>[0]> = {},
) {
  render(
    <RequestTable page={data} showSector={false} pageParams={{}} {...props} />,
  );
}

const HEADERS = [
  "Descrição",
  "Destino",
  "Itens",
  "Quem criou",
  "Criada em",
  "Status",
  "Dias no status",
];

describe("RequestTable", () => {
  it("é uma tabela por papel, com nome, dois grupos de linhas e as colunas da spec", () => {
    setup(page([item()]));

    const table = screen.getByRole("table", { name: "Solicitações" });
    expect(within(table).getAllByRole("rowgroup")).toHaveLength(2);
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(HEADERS);
  });

  it("admin em Todos os setores ganha a coluna Setor depois da descrição", () => {
    setup(page([item({ sectorName: "Setor Teste" })]), { showSector: true });

    expect(
      screen.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual([HEADERS[0], "Setor", ...HEADERS.slice(1)]);
    expect(
      screen.getByRole("cell", { name: "Setor Teste" }),
    ).toBeInTheDocument();
  });

  it.each(
    SECTOR_COLORS,
  )("a célula do setor leva a bolinha de 7px na cor %s", (color) => {
    setup(page([item({ sectorName: "Setor Teste", sectorColor: color })]), {
      showSector: true,
    });

    const dot = screen.getByRole("cell", {
      name: "Setor Teste",
    }).firstElementChild;
    expect(dot).toHaveClass(SECTOR_COLOR_BG[color], "size-[7px]");
    expect(dot).toHaveAttribute("aria-hidden", "true");
  });

  it("cinco setores na mesma página: cada linha com o nome e a cor do seu setor", () => {
    const rows = SECTOR_COLORS.map((color, index) =>
      item({
        description: `Linha ${index}`,
        sectorName: `Setor ${index}`,
        sectorColor: color,
      }),
    );
    setup(page(rows), { showSector: true });

    for (const [index, color] of SECTOR_COLORS.entries()) {
      const line = screen.getByRole("row", {
        name: new RegExp(`Linha ${index}`),
      });
      const cell = within(line).getByRole("cell", { name: `Setor ${index}` });
      expect(cell.firstElementChild).toHaveClass(SECTOR_COLOR_BG[color]);
    }
  });

  it("a linha mostra descrição (link), destino, quem criou, data, status e dias", () => {
    const row = item({
      description: "Rolos para a doca",
      destinationName: "Doca 3",
      createdByName: "Ana Teste",
      status: "in_transit",
      itemCount: 2,
      daysInStatus: 4,
    });
    setup(page([row]));

    const line = screen.getByRole("row", { name: /Rolos para a doca/ });
    const link = within(line).getByRole("link", { name: "Rolos para a doca" });
    expect(link).toHaveAttribute("href", `/solicitacoes/${row.id}`);
    expect(link).toHaveAttribute("draggable", "false");
    expect(within(line).getByText("Doca 3")).toBeInTheDocument();
    expect(within(line).getByText("Ana Teste")).toBeInTheDocument();
    expect(within(line).getByText("20/11/2026")).toBeInTheDocument();
    expect(
      within(line).getByText("Em separação / Trânsito"),
    ).toBeInTheDocument();
    expect(within(line).getByText("2")).toBeInTheDocument();
    expect(within(line).getByText("4")).toBeInTheDocument();
  });

  it("a linha inteira abre o preview: o link da descrição estica pela linha, e no celular tem 44px", () => {
    setup(page([item({ description: "Rolos para a doca" })]));

    const line = screen.getByRole("row", { name: /Rolos para a doca/ });
    const link = within(line).getByRole("link", { name: "Rolos para a doca" });
    expect(line).toHaveClass("relative", "rounded-[18px]", "hover:bg-accent");
    expect(link.className).toContain("after:absolute");
    expect(link.className).toContain("after:inset-0");
    expect(link.className).toContain("max-md:min-h-11");
  });

  it("o corte de linhas da descrição fica no elemento que contém o texto", () => {
    const row = item({ description: "x".repeat(500) });
    setup(page([row]));

    const link = screen.getByRole("link", { name: "x".repeat(500) });
    const text = within(link).getByText("x".repeat(500));
    expect(text).toHaveClass("line-clamp-2");
    expect(link).not.toHaveClass("line-clamp-2");
  });

  it("quem criou: avatar de 26 pela rota de avatares, com a inclinação do id, e o nome", () => {
    setup(page([item({ id: ROW_ID, createdByName: "Ana Teste" })]));

    const line = screen.getByRole("row", { name: /Solicitação de teste/ });
    const cell = within(line).getAllByRole("cell")[3];
    const frame = cell?.querySelector<HTMLElement>('[data-slot="user-avatar"]');
    expect(frame?.querySelector("img")).toHaveAttribute(
      "src",
      `/api/avatar/v1/${CREATOR_ID}`,
    );
    expect(frame?.className).toContain("26px");
    expect(frame?.style.transform).toBe("rotate(3.9deg)");
    expect(cell).toHaveTextContent("Ana Teste");
  });

  it("nome longo de quem criou é cortado com reticências, sem empurrar a grade", () => {
    const name = "n".repeat(120);
    setup(page([item({ createdByName: name })]));

    expect(screen.getByText(name)).toHaveClass("truncate");
  });

  it("Itens, Criada em e Dias no status ficam à direita com tabular-nums", () => {
    setup(
      page([
        item({ description: "Linha única", itemCount: 0, daysInStatus: 0 }),
      ]),
    );

    for (const name of ["Itens", "Criada em", "Dias no status"]) {
      expect(screen.getByRole("columnheader", { name }).className).toContain(
        "text-right",
      );
    }
    const line = screen.getByRole("row", { name: /Linha única/ });
    const cells = within(line).getAllByRole("cell");
    for (const index of [2, 4, 6]) {
      expect(cells[index]?.className).toContain("text-right");
      expect(cells[index]?.className).toContain("tabular-nums");
    }
  });

  it("com a coluna Setor os números continuam alinhados à direita (uma célula a mais)", () => {
    setup(
      page([
        item({ description: "Linha única", itemCount: 3, daysInStatus: 8 }),
      ]),
      { showSector: true },
    );

    const line = screen.getByRole("row", { name: /Linha única/ });
    const cells = within(line).getAllByRole("cell");
    expect(cells).toHaveLength(8);
    for (const index of [3, 5, 7]) {
      expect(cells[index]?.className).toContain("text-right");
      expect(cells[index]?.className).toContain("tabular-nums");
    }
  });

  it("zero itens e zero dias aparecem como 0, nunca em branco", () => {
    setup(
      page([
        item({ description: "Linha zerada", itemCount: 0, daysInStatus: 0 }),
      ]),
    );

    const line = screen.getByRole("row", { name: /Linha zerada/ });
    const cells = within(line).getAllByRole("cell");
    expect(cells[2]).toHaveTextContent("0");
    expect(cells[6]).toHaveTextContent("0");
  });

  it("o status e a parada usam o selo de 26px, na mesma célula", () => {
    setup(page([item({ status: "in_transit", stale: true, daysInStatus: 5 })]));

    const line = screen.getByRole("row", { name: /Solicitação de teste/ });
    const cell = within(line).getAllByRole("cell")[5];
    expect(
      within(cell as HTMLElement).getByText("Em separação / Trânsito"),
    ).toHaveClass("h-[26px]");
    expect(
      within(cell as HTMLElement).getByText("Parada há 5 dias"),
    ).toHaveClass("h-[26px]");
  });

  it("sem parada não há selo de parada", () => {
    setup(page([item({ stale: false, daysInStatus: 9 })]));

    expect(screen.queryByText(/Parada há/)).toBeNull();
  });

  it("destino digitado ('Outro') aparece com o rótulo de outro destino", () => {
    setup(
      page([
        item({ destinationName: "Galpão Anexo", destinationIsOther: true }),
      ]),
    );

    expect(
      screen.getByText("Galpão Anexo (outro destino)"),
    ).toBeInTheDocument();
  });

  it("a tabela rola na horizontal sozinha, com largura mínima de 980 (1080 com Setor)", () => {
    const { unmount } = render(
      <RequestTable page={page([item()])} showSector={false} pageParams={{}} />,
    );
    const table = screen.getByRole("table", { name: "Solicitações" });
    expect(table).toHaveAttribute("data-slot", "request-table");
    expect(table).toHaveClass("overflow-x-auto");
    expect(table.firstElementChild).toHaveClass("min-w-[980px]");
    unmount();

    render(<RequestTable page={page([item()])} showSector pageParams={{}} />);
    expect(
      screen.getByRole("table", { name: "Solicitações" }).firstElementChild,
    ).toHaveClass("min-w-[1080px]");
  });

  it("o separador entre linhas é um inset de 1px na cor da borda, a partir da segunda", () => {
    setup(
      page([
        item({ description: "Primeira" }),
        item({ description: "Segunda" }),
      ]),
    );

    expect(
      screen.getByRole("row", { name: /Primeira/ }).className,
    ).not.toContain("shadow-[inset_0_1px_0_var(--border)]");
    expect(screen.getByRole("row", { name: /Segunda/ }).className).toContain(
      "shadow-[inset_0_1px_0_var(--border)]",
    );
  });

  it("uma página cheia (20 linhas) são 20 linhas mais o cabeçalho", () => {
    const rows = Array.from({ length: OPERATION_PAGE_SIZE }, (_, index) =>
      item({ description: `Linha ${index}` }),
    );
    setup(page(rows, { total: 45, pageCount: 3 }));

    expect(screen.getAllByRole("row")).toHaveLength(OPERATION_PAGE_SIZE + 1);
  });

  it("uma página só não tem paginação", () => {
    setup(page([item()]));

    expect(screen.queryByRole("navigation", { name: "Paginação" })).toBeNull();
  });

  it("a paginação é numerada, diz o intervalo e preserva os filtros", () => {
    setup(page([item()], { total: 120, pageCount: 6, page: 1 }), {
      pageParams: { visao: "tabela", busca: "rolos" },
    });

    const nav = screen.getByRole("navigation", { name: "Paginação" });
    expect(within(nav).getByText("Mostrando 1–20 de 120")).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Próxima" })).toHaveAttribute(
      "href",
      "/solicitacoes?visao=tabela&busca=rolos&pagina=2",
    );
    expect(within(nav).getByRole("link", { name: "Página 6" })).toHaveAttribute(
      "href",
      "/solicitacoes?visao=tabela&busca=rolos&pagina=6",
    );
    expect(within(nav).getByRole("link", { name: "Página 1" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("no meio: o intervalo muda e voltar à página 1 tira o parâmetro", () => {
    setup(page([item()], { total: 120, pageCount: 6, page: 2 }), {
      pageParams: { visao: "tabela" },
    });

    const nav = screen.getByRole("navigation", { name: "Paginação" });
    expect(within(nav).getByText("Mostrando 21–40 de 120")).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Anterior" })).toHaveAttribute(
      "href",
      "/solicitacoes?visao=tabela",
    );
  });

  it("na última página o intervalo fecha no total e 'Próxima' não é link", () => {
    setup(page([item()], { total: 41, pageCount: 3, page: 3 }), {
      pageParams: { visao: "tabela" },
    });

    const nav = screen.getByRole("navigation", { name: "Paginação" });
    expect(within(nav).getByText("Mostrando 41–41 de 41")).toBeInTheDocument();
    expect(within(nav).queryByRole("link", { name: "Próxima" })).toBeNull();
    expect(
      within(nav).getByRole("button", { name: "Próxima" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("sem linhas só mostra o cabeçalho", () => {
    setup(page([], { total: 0 }));

    expect(screen.getAllByRole("row")).toHaveLength(1);
    expect(screen.queryByRole("navigation", { name: "Paginação" })).toBeNull();
  });
});
