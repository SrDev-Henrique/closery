import { act, fireEvent, render, screen } from "@testing-library/react";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Toaster } from "@/components/ui/sonner";
import {
  dismissUndoToast,
  showUndoToast,
  UNDO_TOAST_DURATION,
} from "@/components/ui/toast-undo";

// O Toaster é o do app e o sonner é o de verdade (sem mock): o relógio é falso e cada passo anda os
// milissegundos que ele precisa (o sonner entrega o toast ao Toaster num setTimeout(0)).

async function advance(ms: number) {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
}

// A saída tem duas etapas em tempos diferentes: um quadro até o sonner marcar o toast como removido e,
// só depois de o React rodar o efeito, os 200ms até ele sair do DOM. Cada etapa pede o seu `advance`.
async function leave() {
  await advance(50);
  await advance(300);
}

async function show(options: Parameters<typeof showUndoToast>[0]) {
  let id: string | number = "";
  act(() => {
    id = showUndoToast(options);
  });
  await advance(1);
  return id;
}

function undoButton(name = "Desfazer"): HTMLElement {
  return screen.getByRole("button", { name });
}

beforeEach(() => {
  vi.useFakeTimers();
  document.documentElement.classList.add("dark");
  render(<Toaster />);
});

afterEach(() => {
  act(() => {
    toast.dismiss();
  });
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  document.documentElement.classList.remove("dark");
});

describe("showUndoToast", () => {
  it("mostra a mensagem e o botão 'Desfazer' e devolve o id do toast", async () => {
    const id = await show({ message: "Observação excluída.", onUndo: vi.fn() });

    expect(screen.getByText("Observação excluída.")).toBeInTheDocument();
    expect(undoButton()).toBeInTheDocument();
    expect(id).toEqual(expect.any(String));
  });

  it("o rótulo do botão é configurável", async () => {
    await show({
      message: "Item removido.",
      onUndo: vi.fn(),
      undoLabel: "Restaurar",
    });

    expect(undoButton("Restaurar")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Desfazer" })).toBeNull();
  });

  it("clicar em 'Desfazer' chama onUndo uma vez e fecha o toast", async () => {
    const onUndo = vi.fn();
    await show({ message: "Observação excluída.", onUndo });

    fireEvent.click(undoButton());
    await leave();

    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Observação excluída.")).not.toBeInTheDocument();
  });

  it("se onUndo lançar, o toast fecha mesmo assim", async () => {
    const onUndo = vi.fn(() => {
      throw new Error("falhou");
    });
    await show({ message: "Observação excluída.", onUndo });

    // O erro do clique é do React; o que importa é o toast não ficar com um botão morto.
    const onError = (event: ErrorEvent) => event.preventDefault();
    window.addEventListener("error", onError);
    try {
      fireEvent.click(undoButton());
    } finally {
      window.removeEventListener("error", onError);
    }
    await leave();

    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Observação excluída.")).not.toBeInTheDocument();
  });

  it("um segundo clique no mesmo toast não desfaz de novo", async () => {
    const onUndo = vi.fn();
    await show({ message: "Observação excluída.", onUndo });
    const button = undoButton();

    fireEvent.click(button);
    fireEvent.click(button);

    expect(onUndo).toHaveBeenCalledTimes(1);
  });

  it("sem tocar em nada dura 7s: 6999ms ainda está na tela e depois some", async () => {
    const onUndo = vi.fn();
    await show({ message: "Observação excluída.", onUndo });

    await advance(UNDO_TOAST_DURATION - 2);
    expect(screen.getByText("Observação excluída.")).toBeInTheDocument();

    await advance(1);
    await advance(400);
    expect(screen.queryByText("Observação excluída.")).not.toBeInTheDocument();
    expect(onUndo).not.toHaveBeenCalled();
  });

  it("com o foco no botão o toast não expira nunca (WCAG 2.2.1)", async () => {
    await show({ message: "Observação excluída.", onUndo: vi.fn() });

    fireEvent.focus(undoButton());
    await advance(60_000);

    expect(screen.getByText("Observação excluída.")).toBeInTheDocument();
    expect(undoButton()).toBeInTheDocument();
  });

  it("ao sair do botão volta a contar 7s inteiros", async () => {
    await show({ message: "Observação excluída.", onUndo: vi.fn() });
    fireEvent.focus(undoButton());
    await advance(20_000);

    fireEvent.blur(undoButton());
    await advance(UNDO_TOAST_DURATION - 100);
    expect(screen.getByText("Observação excluída.")).toBeInTheDocument();

    await advance(100);
    await advance(400);
    expect(screen.queryByText("Observação excluída.")).not.toBeInTheDocument();
  });

  it("foco e blur reemitem o mesmo toast (nada de segundo toast na tela)", async () => {
    await show({ message: "Observação excluída.", onUndo: vi.fn() });

    fireEvent.focus(undoButton());
    await advance(1);
    fireEvent.blur(undoButton());
    await advance(1);

    expect(screen.getAllByText("Observação excluída.")).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "Desfazer" })).toHaveLength(1);
  });

  it("depois do clique, o blur do botão que saiu não recria o toast", async () => {
    const onUndo = vi.fn();
    await show({ message: "Observação excluída.", onUndo });
    const button = undoButton();

    fireEvent.focus(button);
    fireEvent.click(button);
    fireEvent.blur(button);
    await leave();

    expect(screen.queryByText("Observação excluída.")).not.toBeInTheDocument();
    expect(onUndo).toHaveBeenCalledTimes(1);
  });

  it("se o toast foi dispensado por fora, o blur não o recria e 'Desfazer' não vale mais", async () => {
    const onUndo = vi.fn();
    const id = await show({ message: "Observação excluída.", onUndo });
    const button = undoButton();
    fireEvent.focus(button);

    act(() => {
      toast.dismiss(id);
    });
    await advance(1000);
    fireEvent.blur(button);
    await advance(1000);

    expect(screen.queryByText("Observação excluída.")).not.toBeInTheDocument();
    expect(onUndo).not.toHaveBeenCalled();
  });

  it("dois toasts de desfazer são independentes (ids diferentes; desfazer um não mexe no outro)", async () => {
    const first = vi.fn();
    const second = vi.fn();
    const idA = await show({ message: "Primeira.", onUndo: first });
    const idB = await show({ message: "Segunda.", onUndo: second });
    expect(idA).not.toBe(idB);

    const buttons = screen.getAllByRole("button", { name: "Desfazer" });
    expect(buttons).toHaveLength(2);
    fireEvent.click(buttons[0] as HTMLElement);

    const onlyOne = [first, second].filter((fn) => fn.mock.calls.length === 1);
    expect(onlyOne).toHaveLength(1);
  });

  it("mensagem longa aparece inteira", async () => {
    const message = "Observação do item excluída com sucesso. "
      .repeat(6)
      .trim();
    await show({ message, onUndo: vi.fn() });

    expect(screen.getByText(message)).toBeInTheDocument();
    expect(undoButton()).toBeInTheDocument();
  });

  it("o botão só tem texto (nome acessível = o rótulo) e é um button de formulário que não envia nada", async () => {
    await show({ message: "Observação excluída.", onUndo: vi.fn() });

    expect(undoButton()).toHaveAttribute("type", "button");
  });

  it("dismissUndoToast fecha o toast por fora sem chamar onUndo", async () => {
    const onUndo = vi.fn();
    const id = await show({ message: "Observação excluída.", onUndo });

    act(() => {
      dismissUndoToast(id);
    });
    await leave();

    expect(screen.queryByText("Observação excluída.")).not.toBeInTheDocument();
    expect(onUndo).not.toHaveBeenCalled();
  });
});
