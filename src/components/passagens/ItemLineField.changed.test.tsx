import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import type { ItemLine } from "@/features/handovers/types";
import { ItemLineField } from "./ItemLineField";

const LINE: ItemLine = {
  itemId: "a1",
  name: "Rede de proteção",
  unit: "unidade",
  kind: "control",
  quantity: 18,
  note: "",
};

function renderLine(changedFrom?: string | null) {
  render(
    <TooltipProvider>
      <ul>
        <ItemLineField
          line={LINE}
          quantity={20}
          note=""
          noteDraft={undefined}
          onQuantityChange={vi.fn()}
          onQuantityCommit={vi.fn()}
          onNoteOpen={vi.fn()}
          onNoteDraftChange={vi.fn()}
          onNoteCancel={vi.fn()}
          onNoteConfirm={vi.fn()}
          onNoteDelete={vi.fn()}
          changedFrom={changedFrom}
        />
      </ul>
    </TooltipProvider>,
  );
}

describe("ItemLineField: o selo 'Era X' (Corrigir com motivo)", () => {
  it("quantidade alterada: 'Era 18', depois do nome e antes do contador", () => {
    renderLine("18");

    const badge = screen.getByText("Era 18");
    const name = screen.getByText("Rede de proteção", { selector: "span" });
    const counter = screen.getByRole("group", { name: "Rede de proteção" });
    const follows = (before: Node, after: Node) =>
      Boolean(
        before.compareDocumentPosition(after) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      );
    expect(follows(name, badge)).toBe(true);
    expect(follows(badge, counter)).toBe(true);
  });

  it("só a observação mudou: 'Era outra obs.'", () => {
    renderLine("outra obs.");

    expect(screen.getByText("Era outra obs.")).toBeInTheDocument();
  });

  it("o selo é o Badge info de 22px com o lápis decorativo e não é um controle", () => {
    renderLine("18");

    const badge = screen.getByText("Era 18");
    expect(badge).toHaveClass("bg-info", "text-info-foreground");
    expect(badge.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(
      screen.queryByRole("button", { name: /Era 18/ }),
    ).not.toBeInTheDocument();
  });

  it.each([
    ["sem a prop", undefined],
    ["null", null],
    ["vazia", ""],
  ])("%s: nenhum selo", (_label, value) => {
    renderLine(value);

    expect(screen.queryByText(/^Era /)).not.toBeInTheDocument();
  });

  it("nome longo quebra linha dentro do mesmo bloco, sem empurrar o contador", () => {
    render(
      <TooltipProvider>
        <ul>
          <ItemLineField
            line={{
              ...LINE,
              name: "Rede de proteção de carga especial internacional com nome muito longo",
            }}
            quantity={20}
            note=""
            noteDraft={undefined}
            onQuantityChange={vi.fn()}
            onQuantityCommit={vi.fn()}
            onNoteOpen={vi.fn()}
            onNoteDraftChange={vi.fn()}
            onNoteCancel={vi.fn()}
            onNoteConfirm={vi.fn()}
            onNoteDelete={vi.fn()}
            changedFrom="18"
          />
        </ul>
      </TooltipProvider>,
    );

    const badge = screen.getByText("Era 18");
    expect(badge.parentElement).toHaveClass("flex-wrap", "min-w-0");
  });
});
