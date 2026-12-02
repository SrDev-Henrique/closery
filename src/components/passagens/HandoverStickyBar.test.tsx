import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { spDate } from "../../../test/clock";
import { HandoverStickyBar } from "./HandoverStickyBar";

const LAST = {
  at: spDate("2026-11-20", "17:58"),
  byName: "Ana Teste",
  byId: "u-ana",
};

function renderBar(
  props: Partial<Parameters<typeof HandoverStickyBar>[0]> = {},
) {
  return render(
    <HandoverStickyBar
      status={{ kind: "idle" }}
      lastSaved={null}
      onRetry={vi.fn()}
      {...props}
    >
      <button type="button">Entregar turno</button>
    </HandoverStickyBar>,
  );
}

describe("HandoverStickyBar", () => {
  it("o status curto e o botão moram na mesma pílula --menu com a sombra da barra", () => {
    renderBar({ lastSaved: LAST });

    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Salvo às 17:58 por Ana Teste");
    const pill = status.parentElement;
    expect(pill).toHaveClass("rounded-full", "bg-menu", "shadow-bar");
    expect(pill).toContainElement(
      screen.getByRole("button", { name: "Entregar turno" }),
    );
  });

  it.each([
    [{ kind: "saving" }, "Salvando…"],
    [{ kind: "saved", at: spDate("2026-11-20", "09:10") }, "Salvo às 09:10"],
    [{ kind: "idle" }, "Nada salvo ainda."],
  ] as const)("status %o mostra '%s'", (status, text) => {
    renderBar({ status });
    expect(screen.getByRole("status")).toHaveTextContent(text);
  });

  it("sem autosave (status null) não há região de status e os botões vão para a direita", () => {
    renderBar({ status: null });

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    const button = screen.getByRole("button", { name: "Entregar turno" });
    expect(button.parentElement).toHaveClass("ml-auto");
  });

  it("aceita dois botões lado a lado (Cancelar e Registrar)", () => {
    render(
      <HandoverStickyBar status={null} lastSaved={null} onRetry={vi.fn()}>
        <button type="button">Cancelar</button>
        <button type="button">Registrar</button>
      </HandoverStickyBar>,
    );
    const [first, second] = screen.getAllByRole("button");
    expect(first?.parentElement).toBe(second?.parentElement);
  });

  it("no erro de salvamento o botão chama onRetry e a mensagem real fica para o leitor de tela", async () => {
    const onRetry = vi.fn();
    renderBar({ status: { kind: "error", message: "Sem conexão." }, onRetry });

    expect(screen.getByText("Sem conexão.")).toHaveClass("sr-only");
    await userEvent.click(
      screen.getByRole("button", { name: "Não salvo · Tentar de novo" }),
    );
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("o erro do envio aparece como alerta acima da pílula, não dentro dela", () => {
    renderBar({
      error: "Esta passagem já foi entregue por Bruno Teste às 14:05.",
    });

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(
      "Esta passagem já foi entregue por Bruno Teste às 14:05.",
    );
    expect(alert).toHaveClass("bg-menu", "shadow-bar");
    expect(screen.getByRole("status").parentElement).not.toContainElement(
      alert,
    );
    expect(
      alert.compareDocumentPosition(screen.getByRole("status")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("sem erro (null ou ausente) nenhum alerta", () => {
    const { rerender } = renderBar({ error: null });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    rerender(
      <HandoverStickyBar
        status={{ kind: "idle" }}
        lastSaved={null}
        onRetry={vi.fn()}
      >
        <button type="button">Entregar turno</button>
      </HandoverStickyBar>,
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
