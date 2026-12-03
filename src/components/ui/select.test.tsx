import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  MotionTree,
  recordStyle,
  scaleOf,
  stubReducedMotion,
  styleOnInsert,
} from "../../../test/motion";
import { PILL_EYEBROW_OPACITY, Select } from "./select";

const OPTIONS = [
  { value: "all", label: "Todas" },
  { value: "delivered", label: "Entregues" },
  { value: "inactive", label: "(inativo)", disabled: true },
];

const POPUP = '[data-slot="select-popup"]';
const CHEVRON = '[data-slot="select-chevron"]';

function renderSelect(props: Partial<Parameters<typeof Select>[0]> = {}) {
  return render(
    <MotionTree>
      <Select
        label="Situação"
        value="all"
        options={OPTIONS}
        onValueChange={vi.fn()}
        {...props}
      />
    </MotionTree>,
  );
}

function element(selector: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`${selector} ausente`);
  return found;
}

/** O ângulo de um `transform` do `style` (0 para "none" ou vazio). */
function rotateOf(transform: string): number {
  const match = /rotate\((-?[\d.]+)deg\)/i.exec(transform);
  return match ? Number(match[1]) : 0;
}

describe("Select", () => {
  let restoreMedia: () => void = () => {};

  afterEach(() => {
    restoreMedia();
    restoreMedia = () => {};
  });

  it("abre, mostra as opções e chama onValueChange com o valor escolhido", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderSelect({ onValueChange });

    expect(screen.getByRole("combobox")).toHaveAttribute(
      "aria-label",
      "Situação",
    );
    expect(screen.getByRole("combobox")).toHaveClass("h-11", "rounded-full");
    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: "Entregues" }));
    expect(onValueChange).toHaveBeenCalledWith("delivered");
  });

  it("não escolhe uma opção desabilitada", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderSelect({ onValueChange });
    await user.click(screen.getByRole("combobox"));
    const option = await screen.findByRole("option", { name: "(inativo)" });
    expect(option).toHaveAttribute("aria-disabled", "true");
    await user.click(option);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("mostra o placeholder quando não há valor e usa o painel de menu", async () => {
    const user = userEvent.setup();
    renderSelect({
      label: "Turno",
      value: null,
      options: [
        { value: "todos", label: "Todos os turnos" },
        { value: "um", label: "Turno 1" },
      ],
      placeholder: "Todos os turnos",
    });
    expect(screen.getByText("Todos os turnos")).toBeTruthy();
    await user.click(screen.getByRole("combobox"));
    const list = await screen.findByRole("listbox");
    expect(list.parentElement).toHaveClass(
      "bg-menu",
      "shadow-menu",
      "p-1.5",
      "rounded-[22px]",
    );
    expect(list.querySelector("[role=option]")).toHaveClass("min-h-[42px]");
  });

  it("o gatilho mantém o contorno de foco visível", () => {
    renderSelect({ label: "Item" });
    expect(screen.getByRole("combobox")).toHaveClass(
      "outline-none",
      "focus-visible:outline-solid",
    );
  });

  it("o gatilho tem a largura do conteúdo (sem minWidth fixo), padding 0 14px 0 16px, gap 8 e teto de 320px", () => {
    renderSelect({ eyebrow: "Situação" });
    const trigger = screen.getByRole("combobox");
    expect(trigger).toHaveClass("pl-4", "pr-3.5", "gap-2", "max-w-[320px]");
    expect(trigger.style.minWidth).toBe("");
  });

  it("o rótulo mono usa a opacidade de PILL_EYEBROW_OPACITY (0,7) e o valor continua no gatilho", () => {
    renderSelect({ eyebrow: "Situação" });
    const eyebrow = screen
      .getByRole("combobox")
      .querySelector<HTMLElement>("span.font-mono");
    expect(PILL_EYEBROW_OPACITY).toBe(0.7);
    expect(eyebrow).toHaveTextContent("Situação");
    expect(eyebrow?.style.opacity).toBe("0.7");
  });
});

describe("Select — popup", () => {
  it("o Positioner fica embaixo, alinhado à esquerda e sem alinhar o item ao gatilho (o popup não cobre o gatilho)", async () => {
    const user = userEvent.setup();
    renderSelect();
    await user.click(screen.getByRole("combobox"));
    const positioner = (await screen.findByRole("listbox")).parentElement
      ?.parentElement;
    expect(positioner).toHaveAttribute("data-side", "bottom");
    expect(positioner).toHaveAttribute("data-align", "start");
  });

  it("a largura mínima do popup é a do conteúdo mais o padding: 232 por padrão e 332 com popupMinWidth=320", async () => {
    const user = userEvent.setup();
    const first = renderSelect();
    await user.click(screen.getByRole("combobox"));
    expect(
      (await screen.findByRole("listbox")).parentElement?.style.minWidth,
    ).toBe("232px");
    first.unmount();

    renderSelect({ popupMinWidth: 320 });
    await user.click(screen.getByRole("combobox"));
    await waitFor(() =>
      expect(screen.getByRole("listbox").parentElement?.style.minWidth).toBe(
        "332px",
      ),
    );
  });

  it("as opções têm 1px entre si, 42px, padding 0 14px 0 10px, gap 10 e 14,5px", async () => {
    const user = userEvent.setup();
    renderSelect();
    await user.click(screen.getByRole("combobox"));
    const list = await screen.findByRole("listbox");
    expect(list).toHaveClass("gap-px", "flex", "flex-col");
    const option = screen.getByRole("option", { name: "Entregues" });
    expect(option).toHaveClass(
      "min-h-[42px]",
      "rounded-[14px]",
      "pr-3.5",
      "pl-2.5",
      "gap-2.5",
      "text-[14.5px]",
      "leading-[normal]",
    );
  });

  it("a opção levada pelo teclado leva o anel de foco (focus-visible, inset), sem anel no hover do mouse", async () => {
    const user = userEvent.setup();
    renderSelect();
    await user.click(screen.getByRole("combobox"));
    const option = screen.getByRole("option", { name: "Entregues" });
    expect(option).toHaveClass(
      "outline-none",
      "focus-visible:ring-2",
      "focus-visible:ring-ring",
      "focus-visible:ring-inset",
      "data-highlighted:bg-accent",
    );
    // O anel só vale com `:focus-visible` (teclado): o hover do mouse só pinta o fundo.
    expect(option).not.toHaveClass("data-highlighted:ring-2");
  });

  it("o Check de 16px fica reservado em todas as opções (opacity-0 nas não marcadas, nunca hidden) e a marcada vai a 600", async () => {
    const user = userEvent.setup();
    renderSelect();
    await user.click(screen.getByRole("combobox"));
    const selected = await screen.findByRole("option", { name: "Todas" });
    const other = screen.getByRole("option", { name: "Entregues" });

    expect(selected).toHaveAttribute("data-selected");
    expect(other).not.toHaveAttribute("data-selected");
    for (const option of [selected, other]) {
      const indicator = option.querySelector<HTMLElement>("span[aria-hidden]");
      expect(indicator?.querySelector("svg")).toBeTruthy();
      expect(indicator).not.toHaveAttribute("hidden");
      expect(indicator).toHaveClass(
        "size-4",
        "opacity-0",
        "group-data-[selected]/option:opacity-100",
      );
    }
    expect(other).toHaveClass("group/option", "data-[selected]:font-semibold");
  });

  it("Esc fecha o popup e o portal desmonta (sem keepMounted)", async () => {
    const user = userEvent.setup();
    renderSelect();
    await user.click(screen.getByRole("combobox"));
    await screen.findByRole("listbox");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  });
});

describe("Select — campo de formulário (id, disabled, aria-invalid, aria-describedby, teclado)", () => {
  function renderField(props: Partial<Parameters<typeof Select>[0]> = {}) {
    return render(
      <MotionTree>
        <label htmlFor="campo-unidade">Unidade</label>
        <p id="dica-unidade">Escolha a unidade do item.</p>
        <Select
          id="campo-unidade"
          label="Unidade"
          value="all"
          options={OPTIONS}
          onValueChange={vi.fn()}
          popupWidth="anchor"
          {...props}
        />
      </MotionTree>,
    );
  }

  it("o rótulo visível aponta para o gatilho pelo id e clicar nele abre a lista", async () => {
    const user = userEvent.setup();
    renderField();

    expect(screen.getByLabelText("Unidade")).toBe(screen.getByRole("combobox"));
    await user.click(screen.getByText("Unidade", { selector: "label" }));

    expect(await screen.findByRole("listbox")).toBeInTheDocument();
  });

  it("abre, mostra as opções com a marcada e escolhe uma com o valor certo", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderField({ onValueChange });

    await user.click(screen.getByRole("combobox"));

    expect(
      await screen.findByRole("option", { name: "Todas", selected: true }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("option", { name: "Entregues" }));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("delivered");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  });

  it("desabilitado: não abre, não escolhe e sai do foco", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderField({ disabled: true, onValueChange });

    const trigger = screen.getByRole("combobox");
    expect(trigger).toBeDisabled();
    await user.click(trigger);
    await user.tab();

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger).not.toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("ariaInvalid e ariaDescribedBy ligam o erro e a descrição ao gatilho", () => {
    renderField({ ariaInvalid: true, ariaDescribedBy: "dica-unidade" });

    const trigger = screen.getByRole("combobox");
    expect(trigger).toBeInvalid();
    expect(trigger).toHaveAccessibleDescription("Escolha a unidade do item.");
  });

  it("sem erro o gatilho não é inválido", () => {
    renderField();

    expect(screen.getByRole("combobox")).toBeValid();
  });

  it("teclado: as setas abrem a lista e movem a escolha, Enter confirma", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderField({ onValueChange });

    await user.tab();
    expect(screen.getByRole("combobox")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{Enter}");

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("delivered");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  });

  it("teclado: Esc fecha a lista sem escolher e o foco volta ao gatilho", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderField({ onValueChange });

    await user.tab();
    await user.keyboard("{ArrowDown}");
    await screen.findByRole("listbox");
    await user.keyboard("{Escape}");

    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(onValueChange).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByRole("combobox")).toHaveFocus());
  });
});

describe("Select — Motion", () => {
  let restoreMedia: () => void = () => {};

  afterEach(() => {
    restoreMedia();
    restoreMedia = () => {};
  });

  it("o popup entra crescendo de 0,96 com fade e para no lugar", async () => {
    restoreMedia = stubReducedMotion(false);
    const user = userEvent.setup();
    renderSelect();
    const first = styleOnInsert(POPUP, ["transform", "opacity"]);
    await user.click(screen.getByRole("combobox"));

    const start = await first;
    expect(start.opacity).toBe("0");
    expect(scaleOf(start.transform ?? "")).toBe(0.96);
    await waitFor(() => {
      expect(element(POPUP).style.opacity).toBe("1");
      expect(element(POPUP).style.transform).toBe("none");
    });
  });

  it("com movimento reduzido, o popup só faz fade (sem escala)", async () => {
    restoreMedia = stubReducedMotion(true);
    const user = userEvent.setup();
    renderSelect();
    const first = styleOnInsert(POPUP, ["transform", "opacity"]);
    await user.click(screen.getByRole("combobox"));

    expect(await first).toEqual({ transform: "", opacity: "0" });
    await waitFor(() => expect(element(POPUP).style.opacity).toBe("1"));
    expect(element(POPUP).style.transform).toBe("");
  });

  it("o chevron não anima na carga e gira até 180° passando por valores no meio", async () => {
    restoreMedia = stubReducedMotion(false);
    renderSelect();
    expect(rotateOf(element(CHEVRON).style.transform)).toBe(0);

    const seen = await recordStyle(element(CHEVRON), "transform", 700, () => {
      fireEvent.click(screen.getByRole("combobox"));
    });
    const angles = seen.map(rotateOf);
    expect(angles.some((angle) => angle > 0 && angle < 180)).toBe(true);
    // A mola assenta no fim; com a máquina carregada (a suíte inteira em paralelo) ela pode ainda estar
    // a menos de 1° do alvo no fim da janela de 700 ms. O fim se espera, não se cronometra.
    await waitFor(
      () => expect(rotateOf(element(CHEVRON).style.transform)).toBe(180),
      { timeout: 3000 },
    );
  });

  it("com movimento reduzido, o chevron troca na hora (nenhum valor no meio)", async () => {
    restoreMedia = stubReducedMotion(true);
    renderSelect();

    const seen = await recordStyle(element(CHEVRON), "transform", 300, () => {
      fireEvent.click(screen.getByRole("combobox"));
    });
    const angles = seen.map(rotateOf);
    expect(angles.at(-1)).toBe(180);
    expect(angles.filter((angle) => angle > 0 && angle < 180)).toEqual([]);
  });
});
