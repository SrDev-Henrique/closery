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
import { DarkField, ShiftSelect } from "./ShiftSelect";

const OPTIONS = [
  { value: "t1", name: "Turno 1", hours: "08:00–16:00" },
  { value: "t2", name: "Turno 2", hours: "16:00–00:00" },
];

const POPUP = '[data-slot="select-popup"]';
const CHEVRON = '[data-slot="select-chevron"]';

function renderShift(props: Partial<Parameters<typeof ShiftSelect>[0]> = {}) {
  return render(
    <MotionTree>
      <ShiftSelect
        value="t1"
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

describe("ShiftSelect — campo escuro do handoff de passagem", () => {
  it("mostra o eyebrow, o nome e o horário do turno atual", () => {
    render(
      <ShiftSelect value="t1" options={OPTIONS} onValueChange={vi.fn()} />,
    );
    expect(screen.getByText("Turno")).toHaveClass(
      "font-mono",
      "text-[11px]",
      "uppercase",
    );
    expect(screen.getByText("Turno 1")).toHaveClass(
      "font-heading",
      "text-[20px]",
      "font-black",
    );
    expect(screen.getByText("08:00–16:00")).toHaveClass(
      "font-mono",
      "text-[14px]",
    );
  });

  it("o gatilho é um campo escuro de 64px com raio 24 e sem borda", () => {
    render(
      <ShiftSelect value="t1" options={OPTIONS} onValueChange={vi.fn()} />,
    );
    const trigger = screen.getByRole("combobox");
    expect(trigger).toHaveClass(
      "min-h-16",
      "rounded-[24px]",
      "border-0",
      "bg-on-pastel",
      "text-on-pastel-ink",
    );
  });

  it("escolher outra opção chama onValueChange com o valor", async () => {
    const change = vi.fn();
    const user = userEvent.setup();
    render(<ShiftSelect value="t1" options={OPTIONS} onValueChange={change} />);
    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: /Turno 2/ }));
    expect(change).toHaveBeenCalledWith("t2");
  });
});

describe("estado desabilitado", () => {
  it("o gatilho do turno desabilitado fica esmaecido e sem cursor de clique", () => {
    render(
      <ShiftSelect
        value="t1"
        options={OPTIONS}
        onValueChange={vi.fn()}
        disabled
      />,
    );
    const trigger = screen.getByRole("combobox");
    expect(trigger).toHaveAttribute("data-disabled");
    expect(trigger).toHaveClass(
      "data-disabled:opacity-60",
      "data-disabled:cursor-not-allowed",
    );
  });

  it("o campo de data desabilitado esmaece o rótulo inteiro", () => {
    render(
      <DarkField
        id="data"
        label="Data"
        value="2026-11-28"
        onChange={vi.fn()}
        disabled
      />,
    );
    const label = screen.getByText("Data").closest("label");
    expect(screen.getByLabelText("Data")).toBeDisabled();
    expect(label).toHaveClass(
      "has-disabled:opacity-60",
      "has-disabled:cursor-not-allowed",
    );
  });
});

describe("DarkField", () => {
  it("rótulo mono e input de data no mesmo campo escuro", () => {
    render(
      <DarkField
        id="data"
        label="Data"
        value="2026-11-28"
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByText("Data")).toHaveClass("font-mono", "text-[11px]");
    const input = screen.getByLabelText("Data");
    expect(input).toHaveAttribute("type", "date");
    expect(input).toHaveAttribute("value", "2026-11-28");
    expect(input).toHaveClass("bg-transparent", "text-[20px]", "font-black");
  });

  it("o campo mostra o foco no rótulo e declara o esquema escuro do calendário", () => {
    render(
      <DarkField
        id="data"
        label="Data"
        value="2026-11-28"
        onChange={vi.fn()}
      />,
    );
    const label = screen.getByText("Data").closest("label");
    expect(label).toHaveClass(
      "focus-within:outline-2",
      "focus-within:outline-solid",
      "focus-within:outline-offset-2",
      "focus-within:outline-on-pastel",
      "scheme-dark",
    );
  });

  it("o gatilho do turno tem recuo no foco", () => {
    render(
      <ShiftSelect value="t1" options={OPTIONS} onValueChange={vi.fn()} />,
    );
    expect(screen.getByRole("combobox")).toHaveClass(
      "focus-visible:outline-offset-2",
    );
  });

  it("a data é uma coluna de 220px que encolhe até 180 e o input não força altura própria", () => {
    render(
      <DarkField
        id="data"
        label="Data"
        value="2026-11-28"
        onChange={vi.fn()}
      />,
    );
    const label = screen.getByText("Data").closest("label");
    expect(label).toHaveClass("flex-[0_1_220px]", "min-w-45", "min-h-16");
    const input = screen.getByLabelText("Data");
    expect(input).toHaveClass("p-0", "leading-[normal]");
    expect(input).not.toHaveClass("h-11");
  });
});

describe("ShiftSelect sobre as partes do ui/select (PD-E2)", () => {
  let restoreMedia: () => void = () => {};

  afterEach(() => {
    restoreMedia();
    restoreMedia = () => {};
  });

  it("o popup usa o painel de menu e opções de 46px com nome e horário, a escolhida marcada", async () => {
    const user = userEvent.setup();
    renderShift({ value: "t2" });

    await user.click(screen.getByRole("combobox", { name: "Turno" }));
    const list = await screen.findByRole("listbox");

    expect(list.parentElement).toHaveClass(
      "bg-menu",
      "shadow-menu",
      "rounded-[22px]",
      "p-1.5",
    );
    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(2);
    for (const option of options) {
      expect(option).toHaveClass("min-h-[46px]");
    }
    expect(options[0]).toHaveTextContent("Turno 1");
    expect(options[0]).toHaveTextContent("08:00–16:00");
    expect(options[0]).toHaveAttribute("aria-selected", "false");
    expect(options[1]).toHaveTextContent("Turno 2");
    expect(options[1]).toHaveAttribute("aria-selected", "true");
  });

  it("o gatilho continua sendo o combobox 'Turno' e aceita outro rótulo", () => {
    renderShift({ label: "Turno do setor" });
    expect(
      screen.getByRole("combobox", { name: "Turno do setor" }),
    ).toBeInTheDocument();
  });

  it("o teclado abre com Enter, vai ao último com End e escolhe com Enter", async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    renderShift({ onValueChange: change });

    await user.tab();
    expect(screen.getByRole("combobox", { name: "Turno" })).toHaveFocus();
    await user.keyboard("{Enter}");
    await screen.findByRole("listbox");
    await user.keyboard("{End}{Enter}");

    expect(change).toHaveBeenCalledWith("t2");
  });

  it("Esc fecha o popup sem escolher e o foco volta ao gatilho", async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    renderShift({ onValueChange: change });
    const trigger = screen.getByRole("combobox", { name: "Turno" });

    await user.click(trigger);
    await screen.findByRole("listbox");
    await user.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByRole("listbox")).not.toBeInTheDocument(),
    );
    expect(change).not.toHaveBeenCalled();
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("desabilitado, o clique não abre o popup", async () => {
    const user = userEvent.setup();
    renderShift({ disabled: true });

    await user.click(screen.getByRole("combobox", { name: "Turno" }));

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("nome longo de turno não esconde o horário da opção", async () => {
    const user = userEvent.setup();
    const longName = "Turno de reforço da madrugada do pátio norte do terminal";
    renderShift({
      value: "t1",
      options: [{ value: "t1", name: longName, hours: "22:00–06:00" }],
    });

    await user.click(screen.getByRole("combobox", { name: "Turno" }));
    const option = await screen.findByRole("option");

    expect(option).toHaveTextContent(longName);
    expect(option).toHaveTextContent("22:00–06:00");
  });

  it("valor sem opção correspondente mostra o campo sem nome nem horário, sem quebrar", () => {
    renderShift({ value: "nenhum" });
    const trigger = screen.getByRole("combobox", { name: "Turno" });
    expect(trigger).toHaveTextContent("Turno");
    expect(trigger).not.toHaveTextContent("Turno 1");
    expect(trigger).not.toHaveTextContent("08:00");
  });

  it("o popup entra crescendo de 0,96 com fade e para no lugar", async () => {
    restoreMedia = stubReducedMotion(false);
    const user = userEvent.setup();
    renderShift();
    const first = styleOnInsert(POPUP, ["transform", "opacity"]);

    await user.click(screen.getByRole("combobox", { name: "Turno" }));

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
    renderShift();
    const first = styleOnInsert(POPUP, ["transform", "opacity"]);

    await user.click(screen.getByRole("combobox", { name: "Turno" }));

    expect(await first).toEqual({ transform: "", opacity: "0" });
    await waitFor(() => expect(element(POPUP).style.opacity).toBe("1"));
    expect(element(POPUP).style.transform).toBe("");
  });

  it("o chevron não anima na carga e gira até 180° passando por valores no meio", async () => {
    restoreMedia = stubReducedMotion(false);
    renderShift();
    expect(rotateOf(element(CHEVRON).style.transform)).toBe(0);

    const seen = await recordStyle(element(CHEVRON), "transform", 700, () => {
      fireEvent.click(screen.getByRole("combobox", { name: "Turno" }));
    });

    const angles = seen.map(rotateOf);
    expect(angles.some((angle) => angle > 0 && angle < 180)).toBe(true);
    // O fim se espera, não se cronometra: a mola pode assentar depois da janela.
    await waitFor(
      () => expect(rotateOf(element(CHEVRON).style.transform)).toBe(180),
      { timeout: 3000 },
    );
  });

  it("com movimento reduzido, o chevron troca na hora (nenhum valor no meio)", async () => {
    restoreMedia = stubReducedMotion(true);
    renderShift();

    const seen = await recordStyle(element(CHEVRON), "transform", 300, () => {
      fireEvent.click(screen.getByRole("combobox", { name: "Turno" }));
    });

    const angles = seen.map(rotateOf);
    expect(angles.at(-1)).toBe(180);
    expect(angles.filter((angle) => angle > 0 && angle < 180)).toEqual([]);
  });
});
