import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { toGroupView } from "@/features/requests/boardMove";
import { requestGroups, requestListItem } from "../../../test/requestCards";
import { RequestColumn } from "./RequestColumn";
import type { BoardDrag } from "./useBoardDrag";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));

function setup(
  props: Partial<Parameters<typeof RequestColumn>[0]> = {},
  groups = requestGroups([requestListItem(), requestListItem()]),
) {
  const view = toGroupView(groups);
  const onMove = vi.fn();
  render(
    <TooltipProvider>
      <RequestColumn
        group={view.requested}
        moreHref={null}
        showSector={false}
        note={null}
        onMove={onMove}
        {...props}
      />
    </TooltipProvider>,
  );
  return { onMove };
}

describe("RequestColumn", () => {
  it("é uma região com o nome do status e a contagem do servidor", () => {
    setup(
      {},
      requestGroups([requestListItem(), requestListItem()], { requested: 7 }),
    );

    const region = screen.getByRole("region", { name: "Solicitada" });
    expect(within(region).getByRole("heading", { level: 2 })).toHaveTextContent(
      "Solicitada",
    );
    expect(within(region).getByText("7")).toBeInTheDocument();
    expect(within(region).getByText("solicitações")).toHaveClass("sr-only");
    expect(within(region).getAllByRole("article")).toHaveLength(2);
  });

  it("a coluna é o --column de raio 30, com 10 de padding e encaixe no snap; sem borda nem bg-muted", () => {
    setup();

    const region = screen.getByRole("region", { name: "Solicitada" });
    expect(region).toHaveAttribute("data-variant", "column");
    expect(region).toHaveClass(
      "bg-column",
      "rounded-[30px]",
      "p-2.5",
      "gap-2.5",
      "snap-start",
      "min-w-0",
    );
    expect(region.className).not.toMatch(/(^|\s)border(\s|$)/);
    expect(region.className).not.toContain("bg-muted");
  });

  it("a transição do realce do arrasto tem o ramo de movimento reduzido", () => {
    setup();

    expect(screen.getByRole("region", { name: "Solicitada" })).toHaveClass(
      "transition-[background-color,box-shadow]",
      "motion-reduce:transition-none",
    );
  });

  it("cada cartão é um item da lista da coluna (o <li> é do cartão)", () => {
    setup();

    const region = screen.getByRole("region", { name: "Solicitada" });
    const list = within(region).getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
  });

  it("coluna vazia é o bloco tracejado de uma linha", () => {
    setup({}, requestGroups([]));

    expect(screen.getByText("Nenhuma solicitação.")).toHaveClass(
      "border-dashed",
    );
    expect(screen.queryByRole("article")).toBeNull();
  });

  it("mostra a nota quando há", () => {
    setup({ note: "Últimos 30 dias" });

    expect(screen.getByText("Últimos 30 dias")).toBeInTheDocument();
  });

  it("sem moreHref não há Carregar mais", () => {
    setup({ moreHref: null });

    expect(screen.queryByRole("button", { name: "Carregar mais" })).toBeNull();
  });

  it("com moreHref mostra Carregar mais (o da coluna) e quantas linhas aparecem", () => {
    setup(
      { moreHref: "/solicitacoes?mais_solicitada=40" },
      requestGroups([requestListItem(), requestListItem()], { requested: 45 }),
    );

    expect(screen.getByRole("button", { name: "Carregar mais" })).toHaveClass(
      "h-11",
      "bg-card",
    );
    expect(screen.getByText("2 de 45")).toBeInTheDocument();
  });

  it("o botão do cartão chama onMove com a solicitação e o destino", async () => {
    const item = requestListItem({ description: "Fita adesiva" });
    const { onMove } = setup({}, requestGroups([item]));

    await userEvent.click(
      screen.getByRole("button", {
        name: "Mover para Em separação / Trânsito",
      }),
    );

    expect(onMove).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ id: item.id }),
      "in_transit",
    );
  });

  it("com showSector o chip do setor aparece no cartão", () => {
    setup(
      { showSector: true },
      requestGroups([requestListItem({ sectorName: "Setor Teste" })]),
    );

    expect(screen.getByText("Setor Teste")).toBeInTheDocument();
  });

  it("duas colunas na mesma tela têm ids de título diferentes", () => {
    const view = toGroupView(requestGroups([requestListItem()]));
    render(
      <TooltipProvider>
        <RequestColumn
          group={view.requested}
          moreHref={null}
          showSector={false}
          note={null}
          onMove={vi.fn()}
        />
        <RequestColumn
          group={view.requested}
          moreHref={null}
          showSector={false}
          note={null}
          onMove={vi.fn()}
        />
      </TooltipProvider>,
    );

    const ids = screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.id);
    expect(new Set(ids).size).toBe(2);
  });
});

function fakeDrag(overrides: Partial<BoardDrag> = {}): BoardDrag {
  return {
    draggingId: null,
    overStatus: null,
    cardProps: vi.fn(() => ({
      draggable: true as const,
      onDragStart: vi.fn(),
      onDragEnd: vi.fn(),
    })),
    columnProps: vi.fn(() => ({
      onDragEnter: vi.fn(),
      onDragOver: vi.fn(),
      onDragLeave: vi.fn(),
      onDrop: vi.fn(),
      "data-drop": "valid" as const,
    })),
    isValidTarget: () => true,
    ...overrides,
  };
}

describe("RequestColumn: arrasto", () => {
  it("com drag, a coluna recebe os eventos e o data-drop do hook", () => {
    const onDragOver = vi.fn();
    const drag = fakeDrag({
      columnProps: vi.fn(() => ({
        onDragEnter: vi.fn(),
        onDragOver,
        onDragLeave: vi.fn(),
        onDrop: vi.fn(),
        "data-drop": "over" as const,
      })),
    });
    setup({ drag });

    const region = screen.getByRole("region", { name: "Solicitada" });
    expect(drag.columnProps).toHaveBeenCalledWith("requested");
    expect(region).toHaveAttribute("data-drop", "over");
    fireEvent.dragOver(region);
    expect(onDragOver).toHaveBeenCalledTimes(1);
  });

  it("cada cartão fica arrastável (o <li> ganha draggable) e o arrastado vai a .4", () => {
    const item = requestListItem({ description: "Rolos" });
    const drag = fakeDrag({ draggingId: item.id });
    setup({ drag }, requestGroups([item]));

    expect(screen.getByRole("listitem")).toHaveAttribute("draggable", "true");
    expect(drag.cardProps).toHaveBeenCalledWith(
      expect.objectContaining({ id: item.id }),
    );
    expect(screen.getByRole("article").style.opacity).toBe("0.4");
  });

  it("um cartão em voo (pending) não é arrastável", () => {
    const item = requestListItem({ description: "Rolos" });
    const drag = fakeDrag();
    const view = toGroupView(requestGroups([item]));
    const group = {
      ...view.requested,
      rows: view.requested.rows.map((row) => ({ ...row, pending: true })),
    };
    setup({ drag, group });

    expect(screen.getByRole("listitem")).not.toHaveAttribute("draggable");
    expect(drag.cardProps).not.toHaveBeenCalled();
  });

  it("sem drag (os testes antigos, a Lista) nada é arrastável e a coluna não ganha data-drop", () => {
    setup();

    for (const item of screen.getAllByRole("listitem")) {
      expect(item).not.toHaveAttribute("draggable");
    }
    expect(
      screen.getByRole("region", { name: "Solicitada" }),
    ).not.toHaveAttribute("data-drop");
  });

  it("a coluna leva o realce de cada status só sob data-drop=over, mais o contorno das válidas", () => {
    setup({ drag: fakeDrag() });

    const region = screen.getByRole("region", { name: "Solicitada" });
    expect(region).toHaveClass(
      "data-[drop=over]:bg-accent",
      "data-[drop=valid]:shadow-[inset_0_0_0_2px_var(--border)]",
      "transition-[background-color,box-shadow]",
    );
  });
});
