import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import type { FieldValues, ItemLine } from "@/features/handovers/types";
import { HandoverFields } from "./HandoverFields";
import { useNoteDrafts } from "./useNoteDrafts";

const REDE: ItemLine = {
  itemId: "a1",
  name: "Rede de proteção",
  unit: "rolo",
  kind: "control",
  quantity: 0,
  note: "",
};
const FITA: ItemLine = {
  itemId: "b1",
  name: "Fita adesiva",
  unit: "rolo",
  kind: "stock",
  quantity: 0,
  note: "",
};

const EMPTY_VALUES: FieldValues = {
  occurrencesText: "",
  nextShiftText: "",
  quantities: { a1: 0, b1: 0 },
  notes: { a1: "", b1: "" },
};

type FieldsProps = ComponentProps<typeof HandoverFields>;
type HostProps = Omit<FieldsProps, "noteDrafts" | "onNoteConfirm"> & {
  onNoteConfirmed: (itemId: string, text: string | undefined) => void;
};

// O pai de teste: dono do `useNoteDrafts`, como o formulário. `onNoteConfirm` confirma o rascunho e
// repassa o texto devolvido ao teste.
function Host({ onNoteConfirmed, ...props }: HostProps) {
  const noteDrafts = useNoteDrafts();
  return (
    <HandoverFields
      {...props}
      noteDrafts={noteDrafts}
      onNoteConfirm={(itemId) =>
        onNoteConfirmed(itemId, noteDrafts.confirm(itemId))
      }
    />
  );
}

function setup(props: Partial<Omit<HostProps, "onNoteConfirmed">> = {}) {
  const onChange = vi.fn();
  const onCommit = vi.fn();
  const onNoteConfirmed = vi.fn();
  const onNoteDelete = vi.fn();
  render(
    <TooltipProvider>
      <Host
        controls={[REDE]}
        stock={[FITA]}
        values={EMPTY_VALUES}
        onChange={onChange}
        onCommit={onCommit}
        onNoteDelete={onNoteDelete}
        onNoteConfirmed={onNoteConfirmed}
        canManageCatalog={false}
        itemsHref="/admin/itens?setor=s1"
        {...props}
      />
    </TooltipProvider>,
  );
  return { onChange, onCommit, onNoteConfirmed, onNoteDelete };
}

describe("HandoverFields — cards do handoff de passagem", () => {
  it("cada seção é um card de raio 32 com padding 28/32 e título Satoshi 20", () => {
    setup();
    const controls = screen
      .getByRole("heading", { name: "Controles" })
      .closest("section");
    expect(controls).toHaveClass(
      "rounded-[32px]",
      "bg-card",
      "p-8",
      "max-md:p-5.5",
      "gap-2.5",
      "flex-col",
    );
    expect(screen.getByRole("heading", { name: "Controles" })).toHaveClass(
      "font-heading",
      "text-[20px]",
      "font-bold",
    );
  });

  it("a seção destacada do próximo turno usa o amarelo do protótipo", () => {
    setup();
    const next = screen.getByText(/Fica para o próximo/).closest("section");
    expect(next).toHaveClass(
      "rounded-[32px]",
      "bg-highlight",
      "text-on-pastel",
      "gap-2.5",
    );
    expect(screen.getByText(/Fica para o próximo/)).toHaveClass(
      "text-[26px]",
      "font-black",
      "max-md:text-[22px]",
    );
  });
});

describe("HandoverFields — cartão amarelo", () => {
  it("a ajuda usa a tinta do amarelo e o campo tem fundo próprio e foco visível", () => {
    setup();
    expect(
      screen.getByText("Opcional. O que quem recebe precisa saber primeiro."),
    ).toHaveClass("text-on-highlight-muted");
    const field = screen.getAllByRole("textbox").at(-1);
    expect(field).toHaveClass(
      "bg-on-pastel-soft",
      "border-0",
      "focus-visible:outline-2",
      "focus-visible:outline-solid",
      "focus-visible:outline-on-pastel",
    );
  });

  it("o campo do cartão branco continua com o fundo padrão", () => {
    setup();
    expect(screen.getAllByRole("textbox").at(-2)).not.toHaveClass(
      "bg-on-pastel-soft",
    );
  });
});

describe("HandoverFields", () => {
  it("mostra as quatro seções, na ordem do briefing, com as ajudas", () => {
    setup();

    const headings = screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent);
    expect(headings).toEqual(["Controles", "Estoque"]);
    expect(
      screen.getByText("Soma no período, como redes danificadas."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Contagem de agora. Vale a última, nunca a soma."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Ocorrências do turno")).toBeInTheDocument();
    expect(
      screen.getByText("Opcional. Conte o que saiu do normal."),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("Fica para o próximo turno"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Opcional. O que quem recebe precisa saber primeiro."),
    ).toBeInTheDocument();
  });

  it("controles ficam antes do estoque, e as ocorrências depois dos dois", () => {
    setup();

    const text = document.body.textContent ?? "";
    expect(text.indexOf("Controles")).toBeLessThan(text.indexOf("Estoque"));
    expect(text.indexOf("Estoque")).toBeLessThan(
      text.indexOf("Ocorrências do turno"),
    );
    expect(text.indexOf("Ocorrências do turno")).toBeLessThan(
      text.lastIndexOf("Fica para o próximo turno"),
    );
  });

  it("os números chegam como estão em `values`, nunca em branco", () => {
    setup({
      values: { ...EMPTY_VALUES, quantities: { a1: 12, b1: 0 } },
    });

    expect(
      screen.getByRole("textbox", { name: "Quantidade de Rede de proteção" }),
    ).toHaveValue("12");
    expect(
      screen.getByRole("textbox", { name: "Quantidade de Fita adesiva" }),
    ).toHaveValue("0");
  });

  it("item sem entrada em values cai em 0 (nunca vazio)", () => {
    setup({ values: { ...EMPTY_VALUES, quantities: {}, notes: {} } });

    expect(
      screen.getByRole("textbox", { name: "Quantidade de Rede de proteção" }),
    ).toHaveValue("0");
  });

  it("digitar nas ocorrências chama onChange; sair do campo chama onCommit", async () => {
    const { onChange, onCommit } = setup();

    await userEvent.type(screen.getByLabelText("Ocorrências do turno"), "A");
    expect(onChange).toHaveBeenLastCalledWith({
      field: "occurrences",
      value: "A",
    });

    await userEvent.tab();
    expect(onCommit).toHaveBeenCalledWith({ field: "occurrences", value: "" });
  });

  it("'Fica para o próximo turno' manda o campo nextShift", async () => {
    const { onChange } = setup();

    await userEvent.type(
      screen.getByLabelText("Fica para o próximo turno"),
      "B",
    );

    expect(onChange).toHaveBeenLastCalledWith({
      field: "nextShift",
      value: "B",
    });
  });

  it("+ do item manda quantity com o itemId; a observação só sai quando se confirma (nunca por tecla)", async () => {
    const { onChange, onCommit, onNoteConfirmed } = setup();

    await userEvent.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    expect(onChange).toHaveBeenCalledWith({
      field: "quantity",
      itemId: "a1",
      value: 1,
    });
    expect(onCommit).toHaveBeenCalledWith({
      field: "quantity",
      itemId: "a1",
      value: 1,
    });
    onChange.mockClear();
    onCommit.mockClear();

    await userEvent.click(
      screen.getByRole("button", {
        name: "Adicionar observação em Fita adesiva",
      }),
    );
    await userEvent.type(
      screen.getByLabelText("Observação de Fita adesiva"),
      "x",
    );
    // Digitar não toca nos valores nem no autosave: o texto mora no rascunho local.
    expect(onChange).not.toHaveBeenCalled();
    expect(onCommit).not.toHaveBeenCalled();
    expect(onNoteConfirmed).not.toHaveBeenCalled();

    await userEvent.keyboard("{Enter}");
    expect(onNoteConfirmed).toHaveBeenCalledTimes(1);
    expect(onNoteConfirmed).toHaveBeenCalledWith("b1", "x");
  });

  it("a observação salva aparece como bloco, nunca como campo", () => {
    setup({
      values: { ...EMPTY_VALUES, notes: { a1: "box 4", b1: "" } },
    });

    expect(
      screen.getByRole("button", {
        name: "Editar observação de Rede de proteção",
      }),
    ).toHaveTextContent("box 4");
    expect(
      screen.queryByRole("textbox", { name: "Observação de Rede de proteção" }),
    ).toBeNull();
  });

  it("clicar na observação salva abre o editor com o texto salvo", async () => {
    setup({ values: { ...EMPTY_VALUES, notes: { a1: "box 4", b1: "" } } });

    await userEvent.click(
      screen.getByRole("button", {
        name: "Editar observação de Rede de proteção",
      }),
    );

    expect(screen.getByLabelText("Observação de Rede de proteção")).toHaveValue(
      "box 4",
    );
  });

  it("excluir chama onNoteDelete com o item (o pai grava vazio e mostra o 'Desfazer')", async () => {
    const { onNoteDelete } = setup({
      values: { ...EMPTY_VALUES, notes: { a1: "", b1: "Pedir mais" } },
    });

    await userEvent.click(
      screen.getByRole("button", {
        name: "Excluir observação de Fita adesiva",
      }),
    );

    expect(onNoteDelete).toHaveBeenCalledTimes(1);
    expect(onNoteDelete).toHaveBeenCalledWith("b1");
  });

  it("desabilitado trava as observações salvas e o editor", () => {
    setup({
      disabled: true,
      values: { ...EMPTY_VALUES, notes: { a1: "box 4", b1: "" } },
    });

    expect(
      screen.getByRole("button", {
        name: "Editar observação de Rede de proteção",
      }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", {
        name: "Adicionar observação em Fita adesiva",
      }),
    ).toBeDisabled();
  });

  it("o campo de texto limita 2.000 caracteres e usa fonte de 16px", () => {
    setup();

    const field = screen.getByLabelText("Ocorrências do turno");
    expect(field).toHaveAttribute("maxlength", "2000");
    expect(field).toHaveClass("text-base");
  });

  it("o contador de caracteres só aparece perto do limite", () => {
    setup({
      values: { ...EMPTY_VALUES, occurrencesText: "a".repeat(1799) },
    });
    expect(screen.queryByText(/de 2\.000 caracteres/)).not.toBeInTheDocument();
  });

  it("a partir de 90% mostra quantos caracteres já tem", () => {
    setup({
      values: { ...EMPTY_VALUES, occurrencesText: "a".repeat(1800) },
    });

    expect(screen.getByText("1.800 de 2.000 caracteres")).toBeInTheDocument();
  });

  it("desabilitado trava os campos e os contadores", () => {
    setup({ disabled: true });

    expect(screen.getByLabelText("Ocorrências do turno")).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    ).toBeDisabled();
  });

  it("sem controles, só Estoque aparece", () => {
    setup({ controls: [] });

    expect(
      screen.queryByRole("heading", { name: "Controles" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Estoque" }),
    ).toBeInTheDocument();
  });

  describe("setor sem itens", () => {
    it("operador: pede ao administrador e ainda deixa entregar com ocorrências", () => {
      setup({ controls: [], stock: [] });

      expect(screen.getByText("Nenhum item neste setor.")).toBeInTheDocument();
      expect(
        screen.getByText(
          "Peça a um administrador para cadastrar os itens. Você ainda pode entregar o turno com as ocorrências.",
        ),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("link", { name: "Ir para Itens" }),
      ).not.toBeInTheDocument();
      expect(screen.getByLabelText("Ocorrências do turno")).toBeInTheDocument();
    });

    it("admin: texto próprio e link para os itens do setor", () => {
      setup({ controls: [], stock: [], canManageCatalog: true });

      expect(
        screen.getByText(
          "Cadastre os itens do setor para contá-los na passagem.",
        ),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Ir para Itens" }),
      ).toHaveAttribute("href", "/admin/itens?setor=s1");
    });

    it("sem itens não há seção Controles nem Estoque", () => {
      setup({ controls: [], stock: [] });

      expect(
        screen.queryByRole("heading", { name: "Controles" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { name: "Estoque" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("afterItems (slot da seção de solicitações)", () => {
    const SLOT = (
      <section aria-label="Slot de teste">Solicitações aqui</section>
    );

    function isBefore(first: Node, second: Node): boolean {
      return Boolean(
        first.compareDocumentPosition(second) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      );
    }

    it("aparece depois do Estoque e antes de 'Ocorrências do turno'", () => {
      setup({ afterItems: SLOT });

      const slot = screen.getByText("Solicitações aqui");
      expect(
        isBefore(screen.getByRole("heading", { name: "Estoque" }), slot),
      ).toBe(true);
      expect(
        isBefore(slot, screen.getByLabelText("Ocorrências do turno")),
      ).toBe(true);
      expect(
        isBefore(slot, screen.getByLabelText("Fica para o próximo turno")),
      ).toBe(true);
    });

    it("aparece também quando o setor não tem itens (depois do estado vazio)", () => {
      setup({ controls: [], stock: [], afterItems: SLOT });

      const slot = screen.getByText("Solicitações aqui");
      expect(isBefore(screen.getByText("Nenhum item neste setor."), slot)).toBe(
        true,
      );
      expect(
        isBefore(slot, screen.getByLabelText("Ocorrências do turno")),
      ).toBe(true);
    });

    it("sem a prop, nada muda: só Controles e Estoque como seções", () => {
      setup();

      expect(screen.queryByText("Solicitações aqui")).not.toBeInTheDocument();
      expect(
        screen
          .getAllByRole("heading", { level: 2 })
          .map((heading) => heading.textContent),
      ).toEqual(["Controles", "Estoque"]);
    });

    it("o slot não é afetado por `disabled` e não mexe nos campos", () => {
      setup({ afterItems: SLOT, disabled: true });

      expect(screen.getByText("Solicitações aqui")).toBeInTheDocument();
      expect(screen.getByLabelText("Ocorrências do turno")).toBeDisabled();
    });
  });
});
