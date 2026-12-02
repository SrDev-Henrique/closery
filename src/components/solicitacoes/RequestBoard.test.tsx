import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fail, ok } from "@/features/admin/result";
import type { BoardStatus } from "@/features/requests/types";
import { requestGroups, requestListItem } from "../../../test/requestCards";
import { RequestBoard } from "./RequestBoard";

const mocks = vi.hoisted(() => ({
  moveRequestAction: vi.fn(),
  refresh: vi.fn(),
  replace: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  showUndoToast:
    vi.fn<(args: { message: string; onUndo: () => void }) => void>(),
}));

vi.mock("@/app/(app)/solicitacoes/actions", () => ({
  moveRequestAction: mocks.moveRequestAction,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh, replace: mocks.replace }),
  unstable_rethrow: () => {},
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));
vi.mock("@/components/ui/toast-undo", () => ({
  showUndoToast: mocks.showUndoToast,
  dismissUndoToast: vi.fn(),
}));

const NO_MORE: Record<BoardStatus, string | null> = {
  requested: null,
  in_transit: null,
  delivered: null,
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function setup(
  groups = requestGroups([
    requestListItem({ description: "Rolos" }),
    requestListItem({ description: "Fita", status: "in_transit" }),
  ]),
  props: Partial<Parameters<typeof RequestBoard>[0]> = {},
) {
  return render(
    <RequestBoard
      groups={groups}
      moreHrefs={NO_MORE}
      showSector={false}
      closedWindow={false}
      {...props}
    />,
  );
}

const column = (name: string) => screen.getByRole("region", { name });

describe("RequestBoard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("três colunas na ordem do fluxo, com a contagem do servidor", () => {
    setup(requestGroups([requestListItem()], { requested: 7 }));

    const names = screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent);
    expect(names).toEqual([
      "Solicitada",
      "Em separação / Trânsito",
      "Entregue",
    ]);
    expect(within(column("Solicitada")).getByText("7")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Cancelada" })).toBeNull();
  });

  it("o cartão muda de coluna e as duas contagens mudam antes da resposta", async () => {
    const pending = deferred<ReturnType<typeof ok>>();
    mocks.moveRequestAction.mockReturnValue(pending.promise);
    setup();

    await userEvent.click(
      screen.getByRole("button", {
        name: "Mover para Em separação / Trânsito",
      }),
    );

    const transit = column("Em separação / Trânsito");
    expect(within(transit).getByText("Rolos")).toBeInTheDocument();
    expect(within(transit).getByText("2")).toBeInTheDocument();
    expect(within(column("Solicitada")).getByText("0")).toBeInTheDocument();
    const deliver = within(transit).getAllByRole("button", {
      name: "Mover para Entregue",
    });
    expect(deliver).toHaveLength(2);
    expect(
      deliver.filter((button) => button.hasAttribute("disabled")),
    ).toHaveLength(1);

    await act(async () => {
      pending.resolve(ok());
    });
  });

  it("ok:false devolve o cartão e avisa pelo nome", async () => {
    const pending = deferred<ReturnType<typeof fail>>();
    mocks.moveRequestAction.mockReturnValue(pending.promise);
    setup();

    await userEvent.click(
      screen.getByRole("button", {
        name: "Mover para Em separação / Trânsito",
      }),
    );
    await act(async () => {
      pending.resolve(fail("STATUS_CONFLICT", "Mudou."));
    });

    expect(within(column("Solicitada")).getByText("Rolos")).toBeInTheDocument();
    expect(within(column("Solicitada")).getByText("1")).toBeInTheDocument();
    expect(mocks.toastError).toHaveBeenCalledExactlyOnceWith(
      "Não foi possível mover “Rolos”. Mudou.",
    );
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });

  it("Entregue só mostra a nota dos 30 dias quando não há período", () => {
    setup(undefined, { closedWindow: true });
    expect(
      within(column("Entregue")).getByText("Últimos 30 dias"),
    ).toBeInTheDocument();
    expect(
      within(column("Solicitada")).queryByText("Últimos 30 dias"),
    ).toBeNull();
  });

  it("com período escolhido não há nota", () => {
    setup(undefined, { closedWindow: false });

    expect(screen.queryByText("Últimos 30 dias")).toBeNull();
  });

  it("o trilho é CSS puro: grade em coluna com snap, sem barra, 340 de coluna (1fr com 1020 de área útil, 86% no celular)", () => {
    const { container } = setup();

    const rail = container.querySelector('[data-slot="request-board"]');
    expect(rail).not.toBeNull();
    expect(rail).toHaveClass(
      "grid",
      "grid-flow-col",
      "items-start",
      "gap-3.5",
      "max-md:gap-2.5",
      "snap-x",
      "snap-mandatory",
      "overflow-x-auto",
      "overscroll-x-contain",
      "[scrollbar-width:none]",
      "auto-cols-[340px]",
      "max-md:auto-cols-[86%]",
      "@min-[1020px]/main:auto-cols-[minmax(0,1fr)]",
    );
  });

  it("a sangria até a borda (--pad: 40, 16 no celular) e o crescimento até 1480 saem do 100cqw, sem medir nada em JS", () => {
    const { container } = setup();

    const rail = container.querySelector('[data-slot="request-board"]');
    expect(rail).toHaveClass(
      "[--pad:40px]",
      "max-md:[--pad:16px]",
      "px-(--pad)",
      "scroll-px-(--pad)",
      "pb-1",
    );
    expect(rail?.className).toContain("min(1240px,100cqw)");
    expect(rail?.className).toContain("min(1480px,100cqw)");
  });

  it("as três colunas ficam sempre montadas e visíveis: sem os botões Coluna, sem aria-pressed e sem max-md:hidden", () => {
    setup(requestGroups([requestListItem()], { in_transit: 4, delivered: 9 }));

    expect(screen.queryByRole("group", { name: "Coluna" })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Solicitada \(/ })).toBeNull();
    expect(document.querySelector("[aria-pressed]")).toBeNull();
    for (const name of ["Solicitada", "Em separação / Trânsito", "Entregue"]) {
      expect(column(name).className).not.toContain("max-md:hidden");
      expect(column(name)).toHaveClass("snap-start");
    }
  });

  it("o botão de uma coluna mostra Carregar mais com a contagem do servidor", () => {
    setup(
      requestGroups([requestListItem(), requestListItem()], { requested: 45 }),
      {
        moreHrefs: {
          ...NO_MORE,
          requested: "/solicitacoes?mais_solicitada=40",
        },
      },
    );

    expect(
      within(column("Solicitada")).getByRole("button", {
        name: "Carregar mais",
      }),
    ).toBeInTheDocument();
    expect(
      within(column("Solicitada")).getByText("2 de 45"),
    ).toBeInTheDocument();
    expect(
      within(column("Entregue")).queryByRole("button", {
        name: "Carregar mais",
      }),
    ).toBeNull();
  });

  it("colunas vazias dizem uma linha", () => {
    setup(requestGroups([]));

    expect(screen.getAllByText("Nenhuma solicitação.")).toHaveLength(3);
  });

  describe("arrastar e soltar", () => {
    // O dado do arrasto é um só, como no navegador: o dragstart grava e o dragover/drop leem.
    let stored: string | null = null;
    beforeEach(() => {
      stored = null;
    });
    function transfer() {
      return {
        setData: vi.fn((_type: string, value: string) => {
          stored = value;
        }),
        getData: () => stored ?? "",
        get types() {
          return stored === null ? ["Files"] : ["text/plain"];
        },
        effectAllowed: "uninitialized",
        dropEffect: "none",
      };
    }
    const tick = () =>
      act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
    const cardOf = (description: string) =>
      screen.getByText(description).closest("li") as HTMLElement;

    it("arrastar o cartão para outra coluna faz o mesmo movimento do botão, na hora, e oferece Desfazer", async () => {
      const pending = deferred<ReturnType<typeof ok>>();
      mocks.moveRequestAction.mockReturnValue(pending.promise);
      const item = requestListItem({ description: "Rolos" });
      setup(requestGroups([item]));

      fireEvent.dragStart(cardOf("Rolos"), { dataTransfer: transfer() });
      await tick();
      expect(column("Solicitada")).not.toHaveAttribute("data-drop");
      expect(column("Em separação / Trânsito")).toHaveAttribute(
        "data-drop",
        "valid",
      );
      expect(column("Entregue")).toHaveAttribute("data-drop", "valid");

      fireEvent.dragOver(column("Em separação / Trânsito"), {
        dataTransfer: transfer(),
      });
      expect(column("Em separação / Trânsito")).toHaveAttribute(
        "data-drop",
        "over",
      );
      fireEvent.drop(column("Em separação / Trânsito"), {
        dataTransfer: transfer(),
      });

      expect(mocks.moveRequestAction).toHaveBeenCalledExactlyOnceWith({
        id: item.id,
        from: "requested",
        to: "in_transit",
      });
      expect(
        within(column("Em separação / Trânsito")).getByText("Rolos"),
      ).toBeInTheDocument();
      for (const name of [
        "Solicitada",
        "Em separação / Trânsito",
        "Entregue",
      ]) {
        expect(column(name)).not.toHaveAttribute("data-drop");
      }

      await act(async () => {
        pending.resolve(ok());
      });
      expect(mocks.showUndoToast).toHaveBeenCalledExactlyOnceWith({
        message: "“Rolos” movida para Em separação / Trânsito.",
        onUndo: expect.any(Function),
      });
    });

    it("o Desfazer do toast move o cartão de volta", async () => {
      mocks.moveRequestAction.mockResolvedValue(ok());
      const item = requestListItem({ description: "Rolos" });
      setup(requestGroups([item]));
      fireEvent.dragStart(cardOf("Rolos"), { dataTransfer: transfer() });
      await tick();
      fireEvent.drop(column("Entregue"), { dataTransfer: transfer() });
      await tick();

      await act(async () => {
        mocks.showUndoToast.mock.calls[0]?.[0].onUndo();
      });

      expect(mocks.moveRequestAction).toHaveBeenLastCalledWith({
        id: item.id,
        from: "delivered",
        to: "requested",
      });
    });

    it("soltar na própria coluna não move nada", async () => {
      setup(requestGroups([requestListItem({ description: "Rolos" })]));
      fireEvent.dragStart(cardOf("Rolos"), { dataTransfer: transfer() });
      await tick();

      fireEvent.drop(column("Solicitada"), { dataTransfer: transfer() });

      expect(mocks.moveRequestAction).not.toHaveBeenCalled();
    });

    it("o cartão de Entregue também é arrastável (volta a Solicitada ou Em separação) e não tem botão de mover", () => {
      setup(
        requestGroups([
          requestListItem({ description: "Cabo", status: "delivered" }),
        ]),
      );

      expect(
        within(column("Entregue")).queryByRole("button", {
          name: /^Mover para/,
        }),
      ).toBeNull();
      expect(cardOf("Cabo")).toHaveAttribute("draggable", "true");
    });

    it("um conflito no servidor devolve o cartão e atualiza a tela, igual ao botão", async () => {
      const pending = deferred<ReturnType<typeof fail>>();
      mocks.moveRequestAction.mockReturnValue(pending.promise);
      setup(requestGroups([requestListItem({ description: "Rolos" })]));
      fireEvent.dragStart(cardOf("Rolos"), { dataTransfer: transfer() });
      await tick();
      fireEvent.drop(column("Em separação / Trânsito"), {
        dataTransfer: transfer(),
      });

      await act(async () => {
        pending.resolve(fail("STATUS_CONFLICT", "Mudou."));
      });

      expect(
        within(column("Solicitada")).getByText("Rolos"),
      ).toBeInTheDocument();
      expect(mocks.toastError).toHaveBeenCalledExactlyOnceWith(
        "Não foi possível mover “Rolos”. Mudou.",
      );
      expect(mocks.refresh).toHaveBeenCalledTimes(1);
      expect(mocks.showUndoToast).not.toHaveBeenCalled();
    });
  });
});
