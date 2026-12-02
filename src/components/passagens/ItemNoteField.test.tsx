import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { ItemNoteField } from "./ItemNoteField";
import { useNoteDrafts } from "./useNoteDrafts";

const ITEM = "Rede de proteção";
const ID = "a1";

type HarnessProps = {
  itemName?: string;
  initialNote?: string;
  disabled?: boolean;
  onSave?: (text: string) => void;
  onDelete?: () => void;
};

// Pai que faz o que o formulário faz: guarda o texto salvo, abre o rascunho local e só grava ao confirmar.
function Harness({
  itemName = ITEM,
  initialNote = "",
  disabled = false,
  onSave = () => {},
  onDelete = () => {},
}: HarnessProps) {
  const [note, setNote] = useState(initialNote);
  const drafts = useNoteDrafts();
  return (
    <TooltipProvider>
      <ItemNoteField
        itemName={itemName}
        note={note}
        draft={drafts.drafts[ID]}
        disabled={disabled}
        onOpen={() => drafts.open(ID, note)}
        onDraftChange={(text) => drafts.change(ID, text)}
        onCancel={() => drafts.cancel(ID)}
        onConfirm={() => {
          const text = drafts.confirm(ID);
          if (text === undefined || text === note) return;
          setNote(text);
          onSave(text);
        }}
        onDelete={() => {
          setNote("");
          onDelete();
        }}
      />
    </TooltipProvider>
  );
}

function setup(props: HarnessProps = {}) {
  const onSave = vi.fn();
  const onDelete = vi.fn();
  render(<Harness onSave={onSave} onDelete={onDelete} {...props} />);
  return { user: userEvent.setup(), onSave, onDelete };
}

const add = () =>
  screen.getByRole("button", { name: `Adicionar observação em ${ITEM}` });
const field = () =>
  screen.getByRole("textbox", { name: `Observação de ${ITEM}` });
const cancel = () =>
  screen.getByRole("button", { name: `Cancelar observação de ${ITEM}` });
const save = () =>
  screen.getByRole("button", { name: `Salvar observação de ${ITEM}` });
const saved = () =>
  screen.getByRole("button", { name: `Editar observação de ${ITEM}` });
const remove = () =>
  screen.getByRole("button", { name: `Excluir observação de ${ITEM}` });

function hover(element: HTMLElement) {
  fireEvent.pointerEnter(element, { pointerType: "mouse" });
  fireEvent.mouseEnter(element);
  fireEvent.pointerMove(element, { pointerType: "mouse" });
  fireEvent.mouseMove(element);
}

describe("ItemNoteField — estado 1: sem observação", () => {
  it("mostra só o botão 'Adicionar observação', sem campo e sem bloco", () => {
    setup();

    expect(add()).toHaveTextContent("Adicionar observação");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Editar observação/ }),
    ).not.toBeInTheDocument();
  });

  it("o botão é discreto (32px, transparente, recuado 8px) e tem 44px no celular", () => {
    setup();

    expect(add()).toHaveClass(
      "h-8",
      "max-md:h-11",
      "-ml-2",
      "rounded-full",
      "bg-transparent",
      "text-muted-foreground",
    );
  });

  it("o nome do item longo cabe no rótulo sem quebrar o botão", () => {
    const longName = "Rede de proteção para carga paletizada ".repeat(4).trim();
    setup({ itemName: longName });

    expect(
      screen.getByRole("button", {
        name: `Adicionar observação em ${longName}`,
      }),
    ).toBeInTheDocument();
  });
});

describe("ItemNoteField — estado 2: editando", () => {
  it("abrir mostra o campo vazio com o foco, 200 caracteres e o ✓ desabilitado", async () => {
    const { user } = setup();

    await user.click(add());

    expect(field()).toHaveValue("");
    expect(field()).toHaveFocus();
    expect(field()).toHaveAttribute("maxlength", "200");
    expect(field()).toHaveAttribute("placeholder", "Observação");
    expect(save()).toBeDisabled();
    expect(cancel()).toBeEnabled();
  });

  it("o campo não aceita mais de 200 caracteres (colar 250 corta em 200)", async () => {
    const { user } = setup();

    await user.click(add());
    await user.click(field());
    await user.paste("x".repeat(250));

    expect(field()).toHaveValue("x".repeat(200));
  });

  it("digitar habilita o ✓; só espaços não habilita", async () => {
    const { user } = setup();

    await user.click(add());
    await user.type(field(), "   ");
    expect(save()).toBeDisabled();

    await user.type(field(), "a");
    expect(save()).toBeEnabled();
  });

  it("Enter confirma: grava o texto sem espaços nas pontas, mostra o bloco e devolve o foco a ele", async () => {
    const { user, onSave } = setup();

    await user.click(add());
    await user.type(field(), "  box 4  {Enter}");

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith("box 4");
    expect(saved()).toHaveTextContent("box 4");
    expect(saved()).toHaveFocus();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("o ✓ confirma uma vez só (o blur do clique não confirma de novo)", async () => {
    const { user, onSave } = setup();

    await user.click(add());
    await user.type(field(), "abc");
    await user.click(save());

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith("abc");
    expect(saved()).toHaveTextContent("abc");
  });

  it("tocar no X depois de digitar não confirma nem grava, e o foco vai ao botão de adicionar (PD-E6)", async () => {
    const { user, onSave } = setup();

    await user.click(add());
    await user.type(field(), "texto que não pode sobrar");
    await user.click(cancel());

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(add()).toBeInTheDocument();
    expect(add()).toHaveFocus();
  });

  it("Esc descarta, não grava e devolve o foco ao botão de adicionar", async () => {
    const { user, onSave } = setup();

    await user.click(add());
    await user.type(field(), "abc{Escape}");

    expect(onSave).not.toHaveBeenCalled();
    expect(add()).toHaveFocus();
  });

  it("Enter com o texto só de espaços fecha sem gravar", async () => {
    const { user, onSave } = setup();

    await user.click(add());
    await user.type(field(), "   {Enter}");

    expect(onSave).not.toHaveBeenCalled();
    expect(add()).toBeInTheDocument();
  });

  it("sair do campo para fora do grupo confirma o texto", async () => {
    const { user, onSave } = setup();

    await user.click(add());
    await user.type(field(), "abc");
    await user.click(document.body);

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith("abc");
    expect(saved()).toHaveTextContent("abc");
  });

  it("mover o foco do campo para o X (dentro do grupo) não confirma nada", async () => {
    const { user, onSave } = setup();

    await user.click(add());
    await user.type(field(), "abc");
    await user.tab();

    expect(cancel()).toHaveFocus();
    expect(onSave).not.toHaveBeenCalled();
    expect(field()).toHaveValue("abc");
  });

  it("os botões do grupo têm tooltip", async () => {
    const { user } = setup();

    await user.click(add());
    await user.type(field(), "a");
    hover(cancel());
    await waitFor(() =>
      expect(screen.getByText("Cancelar (Esc)")).toBeInTheDocument(),
    );
    hover(save());
    await waitFor(() =>
      expect(screen.getByText("Salvar (Enter)")).toBeInTheDocument(),
    );
  });
});

describe("ItemNoteField — estado 3: salva", () => {
  it("mostra o texto no bloco e o botão de excluir, sem campo", () => {
    setup({ initialNote: "box 4" });

    expect(saved()).toHaveTextContent("box 4");
    expect(remove()).toBeEnabled();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Adicionar observação/ }),
    ).not.toBeInTheDocument();
  });

  it("um texto longo quebra dentro do bloco, sem empurrar o excluir", () => {
    const longNote = "palavra ".repeat(25).trim();
    setup({ initialNote: longNote });

    expect(saved()).toHaveTextContent(longNote);
    expect(saved()).toHaveClass("min-w-0", "flex-1");
    expect(remove()).toBeInTheDocument();
  });

  it("clicar no bloco abre o campo com o texto salvo, com o foco e o cursor no fim", async () => {
    const { user } = setup({ initialNote: "box 4" });

    await user.click(saved());

    expect(field()).toHaveValue("box 4");
    expect(field()).toHaveFocus();
    expect((field() as HTMLInputElement).selectionStart).toBe(5);
    expect(save()).toBeEnabled();
  });

  it("Enter sem mudar o texto não grava de novo", async () => {
    const { user, onSave } = setup({ initialNote: "box 4" });

    await user.click(saved());
    await user.keyboard("{Enter}");

    expect(onSave).not.toHaveBeenCalled();
    expect(saved()).toHaveFocus();
  });

  it("editar e apertar Esc volta ao texto salvo, sem gravar", async () => {
    const { user, onSave } = setup({ initialNote: "abc" });

    await user.click(saved());
    await user.type(field(), "d");
    expect(field()).toHaveValue("abcd");
    await user.keyboard("{Escape}");

    expect(onSave).not.toHaveBeenCalled();
    expect(saved()).toHaveTextContent("abc");
  });

  it("editar e tocar no X volta ao texto salvo, sem gravar", async () => {
    const { user, onSave } = setup({ initialNote: "abc" });

    await user.click(saved());
    await user.type(field(), "d");
    await user.click(cancel());

    expect(onSave).not.toHaveBeenCalled();
    expect(saved()).toHaveTextContent("abc");
  });

  it("depois de salvar o novo texto, o Esc volta a ele e não ao antigo", async () => {
    const { user, onSave } = setup({ initialNote: "abc" });

    await user.click(saved());
    await user.type(field(), "d{Enter}");
    expect(onSave).toHaveBeenLastCalledWith("abcd");
    await user.click(saved());
    await user.type(field(), "e{Escape}");

    expect(saved()).toHaveTextContent("abcd");
  });

  it("esvaziar o texto salvo habilita o ✓; confirmar grava vazio e volta ao botão de adicionar", async () => {
    const { user, onSave } = setup({ initialNote: "abc" });

    await user.click(saved());
    await user.clear(field());
    expect(save()).toBeEnabled();
    await user.click(save());

    expect(onSave).toHaveBeenCalledWith("");
    expect(add()).toBeInTheDocument();
    expect(add()).toHaveFocus();
  });

  it("largar o campo vazio sobre uma observação salva não a apaga (blur cancela)", async () => {
    const { user, onSave } = setup({ initialNote: "abc" });

    await user.click(saved());
    await user.clear(field());
    await user.click(document.body);

    expect(onSave).not.toHaveBeenCalled();
    expect(saved()).toHaveTextContent("abc");
  });

  it("excluir chama onDelete, volta ao estado 1 e leva o foco ao botão de adicionar", async () => {
    const { user, onDelete, onSave } = setup({ initialNote: "abc" });

    await user.click(remove());

    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
    expect(add()).toBeInTheDocument();
    expect(add()).toHaveFocus();
  });

  it("o excluir tem tooltip", async () => {
    setup({ initialNote: "abc" });

    hover(remove());

    await waitFor(() =>
      expect(screen.getByText("Excluir observação")).toBeInTheDocument(),
    );
  });
});

describe("ItemNoteField — desabilitado", () => {
  it("trava o botão de adicionar", () => {
    setup({ disabled: true });

    expect(add()).toBeDisabled();
  });

  it("trava o bloco e o excluir da observação salva", () => {
    setup({ initialNote: "abc", disabled: true });

    expect(saved()).toBeDisabled();
    expect(remove()).toBeDisabled();
  });
});
