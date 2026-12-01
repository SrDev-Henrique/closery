import { render, screen } from "@testing-library/react";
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

function setup(props: { quantity?: number; note?: string } = {}) {
  const handlers = {
    onQuantityChange: vi.fn(),
    onQuantityCommit: vi.fn(),
    onNoteChange: vi.fn(),
    onNoteCommit: vi.fn(),
  };
  render(
    <TooltipProvider>
      <ul>
        <ItemLineField
          line={LINE}
          quantity={props.quantity ?? 0}
          note={props.note ?? ""}
          {...handlers}
        />
      </ul>
    </TooltipProvider>,
  );
  return handlers;
}

describe("ItemLineField — estados da observação", () => {
  it("o botão de abrir é discreto (32px, sem fundo) como no protótipo", () => {
    setup();
    expect(
      screen.getByRole("button", {
        name: "Adicionar observação em Rede de proteção",
      }),
    ).toHaveClass("h-8", "bg-transparent", "text-muted-foreground", "-ml-2");
  });

  it("ao editar, cancelar e salvar são pílulas redondas de 44px", async () => {
    const handlers = setup({ note: "box 4" });
    const user = userEvent.setup();

    expect(
      screen.getByRole("button", {
        name: "Cancelar observação de Rede de proteção",
      }),
    ).toHaveClass("size-11", "rounded-full", "bg-accent");
    const save = screen.getByRole("button", {
      name: "Salvar observação de Rede de proteção",
    });
    expect(save).toHaveClass("size-11", "rounded-full", "bg-primary");
    expect(save).toBeDisabled();

    const field = screen.getByLabelText("Observação de Rede de proteção");
    expect(field).toHaveClass("h-11", "rounded-[16px]", "bg-accent");
    await user.clear(field);
    await user.type(field, "nova");
    expect(save).toBeEnabled();
    await user.click(save);
    expect(handlers.onNoteCommit).toHaveBeenCalledWith("nova");
  });
});

describe("ItemLineField", () => {
  it("mostra o nome, o contador e a unidade", () => {
    setup({ quantity: 3 });

    expect(
      screen.getByText("Rede de proteção", { selector: "span" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: "Quantidade de Rede de proteção" }),
    ).toHaveValue("3");
    expect(screen.getByText("rolo")).toBeInTheDocument();
  });

  it("a observação começa recolhida atrás de 'Adicionar observação'", async () => {
    setup();

    expect(
      screen.queryByLabelText("Observação de Rede de proteção"),
    ).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", {
        name: "Adicionar observação em Rede de proteção",
      }),
    );

    expect(
      screen.getByLabelText("Observação de Rede de proteção"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Adicionar observação/ }),
    ).not.toBeInTheDocument();
  });

  it("observação já existente abre sozinha", () => {
    setup({ note: "box 4" });

    expect(screen.getByLabelText("Observação de Rede de proteção")).toHaveValue(
      "box 4",
    );
    expect(
      screen.queryByRole("button", { name: /Adicionar observação/ }),
    ).not.toBeInTheDocument();
  });

  it("a observação aceita 200 caracteres, com fonte de 16px", () => {
    setup({ note: "x" });

    const field = screen.getByLabelText("Observação de Rede de proteção");
    expect(field).toHaveAttribute("maxlength", "200");
    expect(field).toHaveClass("text-base", "md:text-base");
    expect(field).not.toHaveClass("text-[15px]");
  });

  it("o autosave continua a cada tecla; salvar/cancelar comitam explicitamente", async () => {
    const { onNoteChange, onNoteCommit } = setup({ note: "a" });
    const user = userEvent.setup();
    const field = screen.getByLabelText("Observação de Rede de proteção");

    await user.type(field, "b");
    expect(onNoteChange).toHaveBeenLastCalledWith("ab");

    await user.click(
      screen.getByRole("button", {
        name: "Cancelar observação de Rede de proteção",
      }),
    );
    expect(onNoteChange).toHaveBeenLastCalledWith("a");

    await user.type(field, "c");
    await user.click(
      screen.getByRole("button", {
        name: "Salvar observação de Rede de proteção",
      }),
    );
    expect(onNoteCommit).toHaveBeenCalledWith("ac");
  });
});
