import {
  act,
  createEvent,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BOARD_STATUSES } from "@/features/requests/status";
import type { BoardStatus, RequestListItem } from "@/features/requests/types";
import { requestListItem } from "../../../test/requestCards";
import { useBoardDrag } from "./useBoardDrag";

// O jsdom não tem DataTransfer nem DragEvent: o `fireEvent` recebe um objeto simples em `dataTransfer` e
// um evento genérico (sem `relatedTarget` no init: o dragleave é montado à mão). O arrasto de verdade, com o
// Chromium, é do E2E (Task 20).
// Como o navegador, o dado do arrasto é um só (o que o `dragstart` gravou): `lost()` o tira, e o arrasto passa a
// ser "de fora" (arquivo, link, texto).
let stored: string | null = null;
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

// O realce entra num setTimeout(0) depois do dragstart (mudar o DOM dentro do dragstart pode cancelar o
// arrasto): os testes esperam esse tick.
const tick = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

function Harness({
  rows,
  onDrop,
}: {
  rows: RequestListItem[];
  onDrop: (request: RequestListItem, to: BoardStatus) => void;
}) {
  const drag = useBoardDrag(onDrop);
  return (
    <div>
      <span data-testid="dragging">{drag.draggingId ?? "nenhum"}</span>
      <span data-testid="over">{drag.overStatus ?? "nenhuma"}</span>
      {BOARD_STATUSES.map((status) => (
        <section key={status} aria-label={status} {...drag.columnProps(status)}>
          <span data-testid={`valid-${status}`}>
            {String(drag.isValidTarget(status))}
          </span>
          {rows
            .filter((row) => row.status === status)
            .map((row) => (
              <p
                key={row.id}
                data-testid={`card-${row.description}`}
                {...drag.cardProps(row)}
              >
                {row.description}
                <span data-testid={`dentro-${row.description}`}>dentro</span>
              </p>
            ))}
        </section>
      ))}
    </div>
  );
}

const column = (status: BoardStatus) =>
  screen.getByRole("region", { name: status });
const card = (name: string) => screen.getByTestId(`card-${name}`);
const valid = (status: BoardStatus) =>
  screen.getByTestId(`valid-${status}`).textContent;

function setup(rows: RequestListItem[]) {
  const onDrop = vi.fn();
  const view = render(<Harness rows={rows} onDrop={onDrop} />);
  return { onDrop, ...view };
}

let consoleError: ReturnType<typeof vi.spyOn>;
let restoreMatchMedia: () => void;

beforeEach(() => {
  stored = null;
  consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  const original = window.matchMedia;
  restoreMatchMedia = () => {
    window.matchMedia = original;
  };
});
afterEach(() => {
  expect(consoleError).not.toHaveBeenCalled();
  consoleError.mockRestore();
  restoreMatchMedia();
});

describe("useBoardDrag", () => {
  it("começar: grava o id, marca o arrasto no tick seguinte e só as outras colunas viram válidas", async () => {
    const item = requestListItem({ description: "Rolos" });
    setup([item]);
    const data = transfer();

    fireEvent.dragStart(card("Rolos"), { dataTransfer: data });

    expect(data.setData).toHaveBeenCalledExactlyOnceWith("text/plain", item.id);
    expect(data.effectAllowed).toBe("move");
    // O realce é adiado: o dragstart não mexe no DOM.
    expect(screen.getByTestId("dragging")).toHaveTextContent("nenhum");
    await tick();
    expect(screen.getByTestId("dragging")).toHaveTextContent(item.id);
    expect(valid("requested")).toBe("false");
    expect(valid("in_transit")).toBe("true");
    expect(valid("delivered")).toBe("true");
    expect(column("requested")).not.toHaveAttribute("data-drop");
    expect(column("in_transit")).toHaveAttribute("data-drop", "valid");
    expect(column("delivered")).toHaveAttribute("data-drop", "valid");
  });

  it("de Entregue dá para voltar a Solicitada e a Em separação, nunca para Entregue", async () => {
    setup([requestListItem({ description: "Cabo", status: "delivered" })]);

    fireEvent.dragStart(card("Cabo"), { dataTransfer: transfer() });
    await tick();

    expect(valid("requested")).toBe("true");
    expect(valid("in_transit")).toBe("true");
    expect(valid("delivered")).toBe("false");
  });

  it("sem arrasto nenhuma coluna é válida e o dragover não aceita nada", () => {
    setup([requestListItem({ description: "Rolos" })]);

    expect(valid("in_transit")).toBe("false");
    const accepted = fireEvent.dragOver(column("in_transit"), {
      dataTransfer: transfer(),
    });
    expect(accepted).toBe(true); // true = ninguém chamou preventDefault
    expect(screen.getByTestId("over")).toHaveTextContent("nenhuma");
  });

  it("entrar: a coluna válida aceita o drop (preventDefault, dropEffect move) e fica 'over'", async () => {
    setup([requestListItem({ description: "Rolos" })]);
    fireEvent.dragStart(card("Rolos"), { dataTransfer: transfer() });
    await tick();

    const data = transfer();
    expect(
      fireEvent.dragEnter(column("in_transit"), { dataTransfer: data }),
    ).toBe(false);
    expect(
      fireEvent.dragOver(column("in_transit"), { dataTransfer: data }),
    ).toBe(false);

    expect(data.dropEffect).toBe("move");
    expect(screen.getByTestId("over")).toHaveTextContent("in_transit");
    expect(column("in_transit")).toHaveAttribute("data-drop", "over");
    expect(column("delivered")).toHaveAttribute("data-drop", "valid");
  });

  it("sair da coluna volta a 'valid'; passar para um filho dela mantém 'over'", async () => {
    setup([requestListItem({ description: "Rolos" })]);
    fireEvent.dragStart(card("Rolos"), { dataTransfer: transfer() });
    await tick();
    fireEvent.dragOver(column("in_transit"), { dataTransfer: transfer() });
    expect(column("in_transit")).toHaveAttribute("data-drop", "over");

    // Para um filho da própria coluna: nada muda.
    const inside = screen.getByTestId("valid-in_transit");
    const stay = createEvent.dragLeave(column("in_transit"));
    Object.defineProperty(stay, "relatedTarget", { value: inside });
    fireEvent(column("in_transit"), stay);
    expect(column("in_transit")).toHaveAttribute("data-drop", "over");

    // Para fora (outra coluna): volta ao realce de válida.
    const leave = createEvent.dragLeave(column("in_transit"));
    Object.defineProperty(leave, "relatedTarget", {
      value: column("delivered"),
    });
    fireEvent(column("in_transit"), leave);
    expect(column("in_transit")).toHaveAttribute("data-drop", "valid");
    expect(screen.getByTestId("over")).toHaveTextContent("nenhuma");
  });

  it("soltar numa coluna válida chama onDrop com a solicitação e o status, e limpa tudo", async () => {
    const item = requestListItem({ description: "Rolos" });
    const { onDrop } = setup([item]);
    fireEvent.dragStart(card("Rolos"), { dataTransfer: transfer() });
    await tick();
    fireEvent.dragOver(column("delivered"), { dataTransfer: transfer() });

    const accepted = fireEvent.drop(column("delivered"), {
      dataTransfer: transfer(),
    });

    expect(accepted).toBe(false); // preventDefault: o navegador não faz nada com o texto solto
    expect(onDrop).toHaveBeenCalledExactlyOnceWith(item, "delivered");
    expect(screen.getByTestId("dragging")).toHaveTextContent("nenhum");
    expect(screen.getByTestId("over")).toHaveTextContent("nenhuma");
    for (const status of BOARD_STATUSES) {
      expect(column(status)).not.toHaveAttribute("data-drop");
    }
  });

  it("soltar na própria coluna não faz nada: nem aceita o dragover nem chama onDrop", async () => {
    const { onDrop } = setup([requestListItem({ description: "Rolos" })]);
    fireEvent.dragStart(card("Rolos"), { dataTransfer: transfer() });
    await tick();

    const accepted = fireEvent.dragOver(column("requested"), {
      dataTransfer: transfer(),
    });
    fireEvent.drop(column("requested"), { dataTransfer: transfer() });

    expect(accepted).toBe(true);
    expect(onDrop).not.toHaveBeenCalled();
    expect(column("requested")).not.toHaveAttribute("data-drop");
  });

  it("um arrasto de fora solto depois de um dragstart sem dragend não move a solicitação antiga", async () => {
    const { onDrop } = setup([requestListItem({ description: "Rolos" })]);
    fireEvent.dragStart(card("Rolos"), { dataTransfer: transfer() });
    await tick();
    expect(column("in_transit")).toHaveAttribute("data-drop", "valid");

    // O cartão saiu do DOM e o dragend nunca veio; agora um arquivo é arrastado de fora.
    stored = null;
    const accepted = fireEvent.dragOver(column("in_transit"), {
      dataTransfer: transfer(),
    });
    fireEvent.drop(column("in_transit"), { dataTransfer: transfer() });

    expect(accepted).toBe(true);
    expect(onDrop).not.toHaveBeenCalled();
    expect(column("in_transit")).not.toHaveAttribute("data-drop");
    expect(screen.getByTestId("dragging")).toHaveTextContent("nenhum");
  });

  it("um texto de fora com outro id solto na coluna também é ignorado e limpa o realce", async () => {
    const { onDrop } = setup([requestListItem({ description: "Rolos" })]);
    fireEvent.dragStart(card("Rolos"), { dataTransfer: transfer() });
    await tick();

    stored = "outro-id";
    fireEvent.drop(column("in_transit"), { dataTransfer: transfer() });

    expect(onDrop).not.toHaveBeenCalled();
    expect(column("in_transit")).not.toHaveAttribute("data-drop");
    expect(screen.getByTestId("over")).toHaveTextContent("nenhuma");
  });

  it("soltar com o drop antes do tick do dragstart também vale (a lógica usa a ref, não o estado)", () => {
    const item = requestListItem({ description: "Rolos" });
    const { onDrop } = setup([item]);

    fireEvent.dragStart(card("Rolos"), { dataTransfer: transfer() });
    fireEvent.drop(column("in_transit"), { dataTransfer: transfer() });

    expect(onDrop).toHaveBeenCalledExactlyOnceWith(item, "in_transit");
  });

  it("ponteiro grosso bloqueia: o dragstart é cancelado e nada fica marcado", async () => {
    window.matchMedia = (query: string): MediaQueryList => ({
      matches: query === "(pointer: coarse)",
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    });
    const { onDrop } = setup([requestListItem({ description: "Rolos" })]);
    const data = transfer();

    const accepted = fireEvent.dragStart(card("Rolos"), { dataTransfer: data });
    await tick();

    expect(accepted).toBe(false);
    expect(data.setData).not.toHaveBeenCalled();
    expect(screen.getByTestId("dragging")).toHaveTextContent("nenhum");
    expect(valid("in_transit")).toBe("false");
    fireEvent.drop(column("in_transit"), { dataTransfer: transfer() });
    expect(onDrop).not.toHaveBeenCalled();
  });

  it("o ponteiro só é lido dentro do dragstart, nunca no render (hidratação)", async () => {
    const spy = vi.spyOn(window, "matchMedia");
    setup([requestListItem({ description: "Rolos" })]);

    expect(spy).not.toHaveBeenCalledWith("(pointer: coarse)");

    fireEvent.dragStart(card("Rolos"), { dataTransfer: transfer() });
    expect(spy).toHaveBeenCalledWith("(pointer: coarse)");
    await tick(); // o realce adiado entra dentro de um act
    spy.mockRestore();
  });

  it("dragend sem soltar limpa o arrasto", async () => {
    setup([requestListItem({ description: "Rolos" })]);
    fireEvent.dragStart(card("Rolos"), { dataTransfer: transfer() });
    await tick();
    expect(column("in_transit")).toHaveAttribute("data-drop", "valid");

    fireEvent.dragEnd(card("Rolos"));

    expect(screen.getByTestId("dragging")).toHaveTextContent("nenhum");
    expect(column("in_transit")).not.toHaveAttribute("data-drop");
  });

  it("um arrasto curtíssimo (dragend antes do tick) não deixa o realce agendado", async () => {
    setup([requestListItem({ description: "Rolos" })]);

    fireEvent.dragStart(card("Rolos"), { dataTransfer: transfer() });
    fireEvent.dragEnd(card("Rolos"));
    await tick();

    expect(screen.getByTestId("dragging")).toHaveTextContent("nenhum");
    expect(column("in_transit")).not.toHaveAttribute("data-drop");
  });

  it("desmontar no meio do arrasto não deixa o tick agendado mexer em estado (nenhum aviso)", async () => {
    const { unmount } = setup([requestListItem({ description: "Rolos" })]);
    fireEvent.dragStart(card("Rolos"), { dataTransfer: transfer() });

    unmount();
    await tick();

    expect(consoleError).not.toHaveBeenCalled();
  });
});
