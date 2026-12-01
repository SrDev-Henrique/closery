import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { spDate } from "../../../test/clock";
import { HandoverActionCard } from "./HandoverActionCard";

const LAST = {
  at: spDate("2026-11-20", "17:58"),
  byName: "Ana Teste",
  byId: "u-ana",
};

function renderCard(
  props: Partial<Parameters<typeof HandoverActionCard>[0]> = {},
) {
  return render(
    <HandoverActionCard
      status={{ kind: "idle" }}
      lastSaved={null}
      onRetry={vi.fn()}
      error={null}
      {...props}
    >
      <button type="button">Entregar turno</button>
    </HandoverActionCard>,
  );
}

describe("HandoverActionCard", () => {
  it("mostra o autosave completo, os botões recebidos e a ajuda, nessa ordem", () => {
    renderCard({
      lastSaved: LAST,
      hint: "Você ainda pode corrigir até alguém confirmar o recebimento.",
    });

    const status = screen.getByRole("status");
    const button = screen.getByRole("button", { name: "Entregar turno" });
    const hint = screen.getByText(
      "Você ainda pode corrigir até alguém confirmar o recebimento.",
    );
    expect(status).toHaveTextContent(
      "Último salvamento às 17:58 por Ana Teste",
    );
    expect(
      status.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      button.compareDocumentPosition(hint) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("sem a ajuda, nenhum parágrafo a mais", () => {
    const { container } = renderCard();
    expect(container.querySelector("p")).toBeNull();
  });

  it("sem erro, nenhum alerta; com erro, o alerta fica entre o status e os botões", () => {
    const { rerender } = renderCard();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    rerender(
      <HandoverActionCard
        status={{ kind: "idle" }}
        lastSaved={null}
        onRetry={vi.fn()}
        error="Há alterações sem salvar."
      >
        <button type="button">Entregar turno</button>
      </HandoverActionCard>,
    );
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Há alterações sem salvar.");
    expect(
      screen.getByRole("status").compareDocumentPosition(alert) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      alert.compareDocumentPosition(
        screen.getByRole("button", { name: "Entregar turno" }),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("no erro de salvamento mostra 'Não salvo.', a mensagem real e o 'Tentar de novo' que chama onRetry", async () => {
    const onRetry = vi.fn();
    renderCard({
      status: { kind: "error", message: "Sem conexão." },
      onRetry,
    });

    expect(screen.getByText("Não salvo.")).toBeInTheDocument();
    expect(screen.getByText("Sem conexão.")).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Tentar de novo" }),
    );
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("aceita mais de um botão (o cartão da correção traz 'Registrar' e 'Cancelar')", () => {
    render(
      <HandoverActionCard
        status={{ kind: "idle" }}
        lastSaved={null}
        onRetry={vi.fn()}
        error={null}
      >
        <button type="button">Registrar correção</button>
        <button type="button">Cancelar</button>
      </HandoverActionCard>,
    );
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });
});
