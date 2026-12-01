import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import type { ItemLine } from "@/features/handovers/types";
import { ItemLineField } from "./ItemLineField";

const LINE: ItemLine = {
  itemId: "a1",
  name: "Caixa de teste",
  unit: "un",
  kind: "control",
  quantity: 0,
  note: "",
};

// Pai que guarda o estado, como o HandoverForm: onChange grava o valor e o
// devolve para o campo.
function Harness({
  initial,
  onCommit,
  disabled = false,
}: {
  initial: string;
  onCommit: (value: string) => void;
  disabled?: boolean;
}) {
  const [note, setNote] = useState(initial);
  return (
    <TooltipProvider>
      <ul>
        <ItemLineField
          line={LINE}
          quantity={0}
          note={note}
          onQuantityChange={vi.fn()}
          onQuantityCommit={vi.fn()}
          onNoteChange={setNote}
          onNoteCommit={(value) => {
            setNote(value);
            onCommit(value);
          }}
          disabled={disabled}
        />
      </ul>
    </TooltipProvider>
  );
}

const open = () =>
  screen.getByRole("button", {
    name: "Adicionar observação em Caixa de teste",
  });
const field = () => screen.getByLabelText("Observação de Caixa de teste");
const cancel = () =>
  screen.getByRole("button", {
    name: "Cancelar observação de Caixa de teste",
  });
const save = () =>
  screen.getByRole("button", { name: "Salvar observação de Caixa de teste" });

describe("ItemLineField — observação com pai que guarda o estado", () => {
  it("depois de digitar, o salvar está habilitado", async () => {
    const user = userEvent.setup();
    render(<Harness initial="" onCommit={vi.fn()} />);
    await user.click(open());
    expect(save()).toBeDisabled();
    await user.type(field(), "abc");
    expect(save()).toBeEnabled();
  });

  it("X depois de digitar sobre observação vazia: fecha e grava vazio", async () => {
    const onCommit = vi.fn();
    const user = userEvent.setup();
    render(<Harness initial="" onCommit={onCommit} />);
    await user.click(open());
    await user.type(field(), "abc");
    await user.click(cancel());

    expect(
      screen.queryByLabelText("Observação de Caixa de teste"),
    ).not.toBeInTheDocument();
    expect(onCommit).toHaveBeenLastCalledWith("");
    await user.click(open());
    expect(field()).toHaveValue("");
  });

  it("Esc depois de editar uma observação existente volta ao texto anterior", async () => {
    const onCommit = vi.fn();
    const user = userEvent.setup();
    render(<Harness initial="abc" onCommit={onCommit} />);
    await user.type(field(), "d");
    expect(field()).toHaveValue("abcd");
    await user.keyboard("{Escape}");
    expect(field()).toHaveValue("abc");
    expect(onCommit).toHaveBeenLastCalledWith("abc");
  });

  it("depois do salvar, Esc volta ao texto confirmado", async () => {
    const onCommit = vi.fn();
    const user = userEvent.setup();
    render(<Harness initial="abc" onCommit={onCommit} />);
    await user.type(field(), "d");
    await user.click(save());
    expect(onCommit).toHaveBeenLastCalledWith("abcd");
    await user.type(field(), "e");
    await user.keyboard("{Escape}");
    expect(field()).toHaveValue("abcd");
    expect(onCommit).toHaveBeenLastCalledWith("abcd");
  });

  it("Enter confirma e atualiza a referência", async () => {
    const onCommit = vi.fn();
    const user = userEvent.setup();
    render(<Harness initial="" onCommit={onCommit} />);
    await user.click(open());
    await user.type(field(), "abc{Enter}");
    expect(onCommit).toHaveBeenLastCalledWith("abc");
    await user.type(field(), "d");
    await user.click(cancel());
    expect(field()).toHaveValue("abc");
  });

  it("esvaziar o campo sobre 'abc' habilita o salvar; confirmar grava vazio e fecha", async () => {
    const onCommit = vi.fn();
    const user = userEvent.setup();
    render(<Harness initial="abc" onCommit={onCommit} />);
    await user.clear(field());
    expect(save()).toBeEnabled();
    await user.click(save());
    expect(onCommit).toHaveBeenLastCalledWith("");
    expect(
      screen.queryByLabelText("Observação de Caixa de teste"),
    ).not.toBeInTheDocument();
  });

  it("sair do campo (blur) grava o texto digitado", async () => {
    const onCommit = vi.fn();
    const user = userEvent.setup();
    render(<Harness initial="" onCommit={onCommit} />);
    await user.click(open());
    await user.type(field(), "abc");
    await user.tab();
    expect(onCommit).toHaveBeenLastCalledWith("abc");
  });

  it("desabilitado trava o cancelar e o salvar", () => {
    render(<Harness initial="abc" onCommit={vi.fn()} disabled />);
    expect(cancel()).toBeDisabled();
    expect(save()).toBeDisabled();
  });
});
