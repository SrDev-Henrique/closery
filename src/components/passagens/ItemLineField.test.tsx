import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import type { ItemLine } from "@/features/handovers/types";
import { ItemLineField } from "./ItemLineField";

const LINE: ItemLine = {
  itemId: "a1",
  name: "Rede de proteção",
  unit: "rolo",
  kind: "control",
  quantity: 0,
  note: "",
};

function setup(
  props: {
    line?: ItemLine;
    quantity?: number;
    note?: string;
    noteDraft?: string;
    disabled?: boolean;
  } = {},
) {
  const handlers = {
    onQuantityChange: vi.fn(),
    onQuantityCommit: vi.fn(),
    onNoteOpen: vi.fn(),
    onNoteDraftChange: vi.fn(),
    onNoteCancel: vi.fn(),
    onNoteConfirm: vi.fn(),
    onNoteDelete: vi.fn(),
  };
  render(
    <TooltipProvider>
      <ul>
        <ItemLineField
          line={props.line ?? LINE}
          quantity={props.quantity ?? 0}
          note={props.note ?? ""}
          noteDraft={props.noteDraft}
          disabled={props.disabled}
          {...handlers}
        />
      </ul>
    </TooltipProvider>,
  );
  return handlers;
}

describe("ItemLineField", () => {
  it("mostra o nome em Satoshi 700, o contador e a unidade", () => {
    setup({ quantity: 3 });

    const name = screen.getByText("Rede de proteção", { selector: "span" });
    expect(name).toHaveClass("font-heading", "text-[16px]", "font-bold");
    expect(
      screen.getByRole("textbox", { name: "Quantidade de Rede de proteção" }),
    ).toHaveValue("3");
    expect(screen.getByText("rolo")).toBeInTheDocument();
  });

  it("a linha tem borda em cima e padding de 16 (border-top + py-4 do protótipo)", () => {
    setup();

    expect(screen.getByRole("listitem")).toHaveClass(
      "border-t",
      "py-4",
      "gap-2.5",
    );
  });

  it("nome de item longo quebra linha dentro do próprio bloco, sem empurrar o contador", () => {
    const longName = "Rede de proteção reforçada para carga paletizada ".repeat(
      3,
    );
    setup({ line: { ...LINE, name: longName.trim() } });

    const name = screen.getByText(longName.trim(), { selector: "span" });
    expect(name).toHaveClass("break-words");
    expect(name.parentElement).toHaveClass("min-w-0", "flex-wrap");
  });

  it("+ do contador chama onQuantityChange e onQuantityCommit com o item", async () => {
    const { onQuantityChange, onQuantityCommit } = setup({ quantity: 1 });

    await userEvent.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );

    expect(onQuantityChange).toHaveBeenCalledWith(2);
    expect(onQuantityCommit).toHaveBeenCalledWith(2);
  });

  it("sem observação e sem rascunho: o botão de adicionar abre pelo onNoteOpen", async () => {
    const { onNoteOpen } = setup();

    await userEvent.click(
      screen.getByRole("button", {
        name: "Adicionar observação em Rede de proteção",
      }),
    );

    expect(onNoteOpen).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("textbox", { name: /Observação de/ })).toBeNull();
  });

  it("com observação salva e sem rascunho: mostra o bloco, nunca o campo", () => {
    setup({ note: "box 4" });

    expect(
      screen.getByRole("button", {
        name: "Editar observação de Rede de proteção",
      }),
    ).toHaveTextContent("box 4");
    expect(screen.queryByRole("textbox", { name: /Observação de/ })).toBeNull();
  });

  it("com rascunho aberto: o campo mostra o texto do rascunho, não o salvo", () => {
    setup({ note: "box 4", noteDraft: "box 5" });

    expect(
      screen.getByRole("textbox", { name: "Observação de Rede de proteção" }),
    ).toHaveValue("box 5");
  });

  it("digitar chama onNoteDraftChange e nada mais (o autosave não vê o rascunho)", () => {
    const { onNoteDraftChange, onQuantityChange, onQuantityCommit } = setup({
      noteDraft: "",
    });

    fireEvent.change(
      screen.getByRole("textbox", { name: "Observação de Rede de proteção" }),
      { target: { value: "abc" } },
    );

    expect(onNoteDraftChange).toHaveBeenCalledWith("abc");
    expect(onQuantityChange).not.toHaveBeenCalled();
    expect(onQuantityCommit).not.toHaveBeenCalled();
  });

  it("Enter confirma, Esc cancela e excluir apaga pelos callbacks próprios", async () => {
    const { onNoteConfirm, onNoteCancel, onNoteDelete } = setup({
      note: "box 4",
      noteDraft: "box 5",
    });
    const user = userEvent.setup();
    const input = screen.getByRole("textbox", {
      name: "Observação de Rede de proteção",
    });

    await user.click(input);
    await user.keyboard("{Enter}");
    expect(onNoteConfirm).toHaveBeenCalledTimes(1);

    await user.keyboard("{Escape}");
    expect(onNoteCancel).toHaveBeenCalledTimes(1);
    expect(onNoteDelete).not.toHaveBeenCalled();
  });

  it("excluir (observação salva) chama onNoteDelete", async () => {
    const { onNoteDelete } = setup({ note: "box 4" });

    await userEvent.click(
      screen.getByRole("button", {
        name: "Excluir observação de Rede de proteção",
      }),
    );

    expect(onNoteDelete).toHaveBeenCalledTimes(1);
  });

  it("desabilitado trava o contador e a observação", () => {
    setup({ disabled: true });

    expect(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", {
        name: "Adicionar observação em Rede de proteção",
      }),
    ).toBeDisabled();
  });
});
