import { render, screen, within } from "@testing-library/react";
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

const CINTA: ItemLine = {
  itemId: "a2",
  name: "Cinta azul",
  unit: "un",
  kind: "control",
  quantity: 0,
  note: "",
};
const TRAVA: ItemLine = {
  itemId: "a3",
  name: "Trava de segurança",
  unit: "un",
  kind: "control",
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

function sectionOf(title: string): HTMLElement {
  const section = screen
    .getByRole("heading", { name: title })
    .closest("section");
  if (!section) throw new Error(`seção "${title}" ausente`);
  return section;
}

describe("HandoverFields — cartões do handoff #3", () => {
  it("o cartão do item tem raio 32, padding 28/32/12 (22/22/8 no celular) e título Satoshi 700 20", () => {
    setup();

    expect(sectionOf("Controles")).toHaveClass(
      "rounded-[32px]",
      "bg-card",
      "flex-col",
      "gap-1",
      "px-8",
      "pt-7",
      "pb-3",
      "max-md:px-5.5",
      "max-md:pt-5.5",
      "max-md:pb-2",
    );
    expect(screen.getByRole("heading", { name: "Controles" })).toHaveClass(
      "font-heading",
      "text-[20px]",
      "font-bold",
    );
  });

  it("os cartões de texto têm padding 28/32 (22 no celular)", () => {
    setup();

    const occurrences = screen
      .getByLabelText("Ocorrências do turno")
      .closest("section");
    expect(occurrences).toHaveClass(
      "rounded-[32px]",
      "bg-card",
      "px-8",
      "py-7",
      "max-md:p-5.5",
    );
  });

  it("a ajuda de cada seção tem 14px em muted-foreground", () => {
    setup();

    expect(
      screen.getByText("Soma no período, como redes danificadas."),
    ).toHaveClass("text-[14px]", "text-muted-foreground");
  });

  it("a coluna dos cartões tem 16px de distância (gap-4)", () => {
    setup();

    expect(sectionOf("Controles").parentElement).toHaveClass("gap-4");
  });

  it("o título de uma seção de item e o da textarea de ocorrências são Satoshi 700 20", () => {
    setup();

    expect(screen.getByText("Ocorrências do turno")).toHaveClass(
      "font-heading",
      "text-[20px]",
      "font-bold",
    );
  });
});

describe("HandoverFields — 'N de M com valor' no cabeçalho (PD-E7)", () => {
  it("tudo zerado e sem observação: 0 de M em cada seção", () => {
    setup();

    expect(
      within(sectionOf("Controles")).getByText("0 de 1 com valor"),
    ).toBeInTheDocument();
    expect(
      within(sectionOf("Estoque")).getByText("0 de 1 com valor"),
    ).toBeInTheDocument();
  });

  it("quantidade maior que zero conta o item na própria seção", () => {
    setup({ values: { ...EMPTY_VALUES, quantities: { a1: 3, b1: 0 } } });

    expect(
      within(sectionOf("Controles")).getByText("1 de 1 com valor"),
    ).toBeInTheDocument();
    expect(
      within(sectionOf("Estoque")).getByText("0 de 1 com valor"),
    ).toBeInTheDocument();
  });

  it("a observação com texto conta, mesmo com quantidade 0", () => {
    setup({
      values: { ...EMPTY_VALUES, notes: { a1: "", b1: "Pedir mais" } },
    });

    expect(
      within(sectionOf("Estoque")).getByText("1 de 1 com valor"),
    ).toBeInTheDocument();
  });

  it("a observação só de espaços não conta", () => {
    setup({ values: { ...EMPTY_VALUES, notes: { a1: "   ", b1: "" } } });

    expect(
      within(sectionOf("Controles")).getByText("0 de 1 com valor"),
    ).toBeInTheDocument();
  });

  it("o teto de 99.999 conta como um item com valor", () => {
    setup({ values: { ...EMPTY_VALUES, quantities: { a1: 99_999, b1: 0 } } });

    expect(
      within(sectionOf("Controles")).getByText("1 de 1 com valor"),
    ).toBeInTheDocument();
  });

  it("com três itens e dois com valor mostra '2 de 3 com valor'", () => {
    setup({
      controls: [REDE, CINTA, TRAVA],
      values: {
        ...EMPTY_VALUES,
        quantities: { a1: 5, a2: 0, a3: 1, b1: 0 },
        notes: { a1: "", a2: "", a3: "", b1: "" },
      },
    });

    expect(
      within(sectionOf("Controles")).getByText("2 de 3 com valor"),
    ).toBeInTheDocument();
  });

  it("o texto é mono 12 em muted-foreground, alinhado à direita do título", () => {
    setup();

    const count = within(sectionOf("Controles")).getByText("0 de 1 com valor");
    expect(count).toHaveClass(
      "font-mono",
      "text-[12px]",
      "text-muted-foreground",
      "tabular-nums",
    );
    expect(count.parentElement).toHaveClass(
      "justify-between",
      "items-baseline",
    );
  });

  it("uma seção sem itens não aparece, nem a contagem dela", () => {
    setup({ controls: [] });

    expect(screen.queryByRole("heading", { name: "Controles" })).toBeNull();
    expect(
      within(sectionOf("Estoque")).getByText("0 de 1 com valor"),
    ).toBeInTheDocument();
  });
});

describe("HandoverFields — textareas surface e cartão amarelo", () => {
  it("ocorrências e próximo turno: 4 linhas, mínimo de 120, 2.000 caracteres e sem md:text-sm", () => {
    setup();

    for (const name of ["Ocorrências do turno", "Fica para o próximo turno"]) {
      const field = screen.getByLabelText(name);
      expect(field).toHaveAttribute("rows", "4");
      expect(field).toHaveAttribute("maxlength", "2000");
      expect(field).toHaveClass("min-h-30");
      // 16px em todas as larguras: a variante surface não carrega o `md:text-sm` da base.
      expect(field).not.toHaveClass("md:text-sm");
    }
  });

  it("o campo do cartão amarelo tem o tom próprio, diferente do campo do cartão branco", () => {
    setup();

    const white = screen.getByLabelText("Ocorrências do turno");
    const yellow = screen.getByLabelText("Fica para o próximo turno");
    expect(yellow.className).not.toBe(white.className);
    // Os overrides locais de antes (foco por contorno e fundo no escuro) saíram: o tom da Task 6 entrega o resto.
    expect(yellow).not.toHaveClass(
      "dark:bg-on-pastel-soft",
      "focus-visible:outline-on-pastel",
    );
    expect(yellow).toHaveAttribute("data-tone", "on-pastel");
  });

  it("o campo do cartão branco não leva o fundo do amarelo", () => {
    setup();

    expect(screen.getAllByRole("textbox").at(-2)).not.toHaveClass(
      "bg-on-pastel-soft",
    );
  });

  it("o cartão do próximo turno usa o amarelo, a tinta do cartão e o título 26/22 em Satoshi 900 com o alerta de 20px", () => {
    setup();

    const next = screen.getByText(/Fica para o próximo/).closest("section");
    expect(next).toHaveClass(
      "rounded-[32px]",
      "bg-highlight",
      "text-on-pastel",
      "px-8",
      "py-7",
    );
    expect(screen.getByText(/Fica para o próximo/)).toHaveClass(
      "items-center",
      "text-[26px]",
      "font-black",
      "max-md:text-[22px]",
    );
    expect(
      screen
        .getByText(/Fica para o próximo/)
        .querySelector("svg[aria-hidden='true']"),
    ).toHaveClass("size-5");
  });

  it("a ajuda do amarelo usa a tinta própria do amarelo", () => {
    setup();

    expect(
      screen.getByText("Opcional. O que quem recebe precisa saber primeiro."),
    ).toHaveClass("text-on-highlight-muted");
  });

  it("o contador de caracteres do amarelo usa a tinta do amarelo; o do branco, a muted-foreground", () => {
    setup({
      values: {
        ...EMPTY_VALUES,
        occurrencesText: "a".repeat(1800),
        nextShiftText: "b".repeat(1900),
      },
    });

    expect(screen.getByText("1.800 de 2.000 caracteres")).toHaveClass(
      "text-muted-foreground",
    );
    expect(screen.getByText("1.900 de 2.000 caracteres")).toHaveClass(
      "text-on-highlight-muted",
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

  describe("beforeItems (slot da seção de solicitações)", () => {
    const SLOT = (
      <section aria-label="Slot de teste">Solicitações aqui</section>
    );

    function isBefore(first: Node, second: Node): boolean {
      return Boolean(
        first.compareDocumentPosition(second) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      );
    }

    it("aparece antes de Controles e Estoque (README §1.3)", () => {
      setup({ beforeItems: SLOT });

      const slot = screen.getByText("Solicitações aqui");
      expect(
        isBefore(slot, screen.getByRole("heading", { name: "Controles" })),
      ).toBe(true);
      expect(
        isBefore(slot, screen.getByRole("heading", { name: "Estoque" })),
      ).toBe(true);
      expect(
        isBefore(slot, screen.getByLabelText("Ocorrências do turno")),
      ).toBe(true);
      expect(
        isBefore(slot, screen.getByLabelText("Fica para o próximo turno")),
      ).toBe(true);
    });

    it("aparece também quando o setor não tem itens (antes do estado vazio)", () => {
      setup({ controls: [], stock: [], beforeItems: SLOT });

      const slot = screen.getByText("Solicitações aqui");
      expect(isBefore(slot, screen.getByText("Nenhum item neste setor."))).toBe(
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
      setup({ beforeItems: SLOT, disabled: true });

      expect(screen.getByText("Solicitações aqui")).toBeInTheDocument();
      expect(screen.getByLabelText("Ocorrências do turno")).toBeDisabled();
    });
  });
});
