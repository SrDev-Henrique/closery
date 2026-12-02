import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ClockAlert } from "lucide-react";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  MotionTree,
  recordStyle,
  stubReducedMotion,
  translateOf,
} from "../../../test/motion";
import { SwitchRow } from "./SwitchRow";

let restoreMedia: () => void = () => {};

afterEach(() => {
  restoreMedia();
  restoreMedia = () => {};
});

// Controlado de verdade: o pai guarda o valor, como o escopo de filtros guarda.
function Harness({
  initial = false,
  disabled = false,
  description,
  onChange = vi.fn(),
}: {
  initial?: boolean;
  disabled?: boolean;
  description?: string;
  onChange?: (checked: boolean) => void;
}) {
  const [checked, setChecked] = useState(initial);
  return (
    <SwitchRow
      label="Só as paradas"
      description={description}
      checked={checked}
      disabled={disabled}
      onCheckedChange={(next) => {
        setChecked(next);
        onChange(next);
      }}
    />
  );
}

const getSwitch = () => screen.getByRole("switch", { name: "Só as paradas" });

function knob(): HTMLElement {
  const element = document.querySelector<HTMLElement>(
    "[data-slot=switch-row-knob]",
  );
  if (!element) throw new Error("faltou o botão do SwitchRow");
  return element;
}

function track(): HTMLElement {
  const element = document.querySelector<HTMLElement>(
    "[data-slot=switch-row-track]",
  );
  if (!element) throw new Error("faltou o trilho do SwitchRow");
  return element;
}

const knobX = () => translateOf(knob().style.transform, "X")?.value ?? 0;

describe("SwitchRow", () => {
  it("é um switch (um <button>) com o nome do rótulo, desligado", () => {
    render(<Harness />);
    const control = getSwitch();
    expect(control.tagName).toBe("BUTTON");
    expect(control).toHaveAttribute("type", "button");
    expect(control).toHaveAttribute("aria-checked", "false");
  });

  it("a descrição é a descrição acessível e não entra no nome", () => {
    render(<Harness description="Mostra só o que está parado" />);
    expect(getSwitch()).toHaveAccessibleDescription(
      "Mostra só o que está parado",
    );
    expect(
      screen.getByRole("switch", { name: "Só as paradas" }),
    ).toBeInTheDocument();
  });

  it("sem descrição não há aria-describedby", () => {
    render(<Harness />);
    expect(getSwitch()).not.toHaveAttribute("aria-describedby");
  });

  it("o ícone é decorativo e opcional", () => {
    const { container, rerender } = render(
      <SwitchRow
        label="Só as paradas"
        icon={ClockAlert}
        checked={false}
        onCheckedChange={vi.fn()}
      />,
    );
    const icon = container.querySelector("svg");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toHaveClass("size-[17px]", "text-warning-foreground");

    rerender(
      <SwitchRow
        label="Só as paradas"
        checked={false}
        onCheckedChange={vi.fn()}
      />,
    );
    expect(container.querySelector("svg")).toBeNull();
  });

  it("clicar liga e desliga, avisando o novo valor", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    await user.click(getSwitch());
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(getSwitch()).toHaveAttribute("aria-checked", "true");

    await user.click(getSwitch());
    expect(onChange).toHaveBeenLastCalledWith(false);
    expect(getSwitch()).toHaveAttribute("aria-checked", "false");
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("o teclado também aciona: Tab, Espaço e Enter", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    await user.tab();
    expect(getSwitch()).toHaveFocus();
    await user.keyboard(" ");
    expect(onChange).toHaveBeenLastCalledWith(true);
    await user.keyboard("{Enter}");
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it("controlado: sem o pai trocar `checked`, o switch não vira", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(
      <SwitchRow
        label="Só as paradas"
        checked={false}
        onCheckedChange={onCheckedChange}
      />,
    );

    await user.click(getSwitch());

    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(getSwitch()).toHaveAttribute("aria-checked", "false");
  });

  it("desabilitado: não avisa, não aceita foco por Tab e fica a .45", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness disabled onChange={onChange} />);

    expect(getSwitch()).toBeDisabled();
    expect(getSwitch()).toHaveClass("disabled:opacity-45");
    await user.click(getSwitch());
    await user.tab();
    expect(onChange).not.toHaveBeenCalled();
    expect(getSwitch()).not.toHaveFocus();
  });

  it("as medidas do protótipo: linha de 52, trilho 46×28, botão de 22", () => {
    render(<Harness />);
    expect(getSwitch()).toHaveClass(
      "min-h-13",
      "w-full",
      "rounded-[20px]",
      "bg-accent",
      "pr-3.5",
      "pl-4",
    );
    expect(track()).toHaveClass(
      "h-7",
      "w-[46px]",
      "flex-none",
      "rounded-full",
      "bg-seg",
      "group-data-checked/switch:bg-warning-foreground",
    );
    expect(knob()).toHaveClass(
      "size-[22px]",
      "top-[3px]",
      "left-[3px]",
      "rounded-full",
      "bg-muted-foreground",
      "group-data-checked/switch:bg-card",
      "shadow-thumb",
    );
  });

  it("o foco é por contorno de token e o texto longo não empurra o trilho", () => {
    render(
      <SwitchRow
        label="Um rótulo bem comprido que quebra em duas linhas no celular de 390px"
        checked={false}
        onCheckedChange={vi.fn()}
      />,
    );
    const control = screen.getByRole("switch");
    expect(control).toHaveClass(
      "outline-none",
      "focus-visible:outline-solid",
      "focus-visible:ring-2",
      "focus-visible:ring-ring",
    );
    expect(track()).toHaveClass("flex-none");
  });

  it("só tokens: nenhum hex nem rgb no HTML", () => {
    const { container } = render(<Harness description="d" />);
    expect(container.innerHTML).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
  });
});

describe("SwitchRow: hidratação e movimento", () => {
  it("o HTML do servidor já traz o botão no lugar: ligado em x=18, desligado sem deslocamento", () => {
    const on = renderToString(
      <SwitchRow label="L" checked onCheckedChange={vi.fn()} />,
    );
    expect(on).toMatch(/translateX\(18px\)/);
    const off = renderToString(
      <SwitchRow label="L" checked={false} onCheckedChange={vi.fn()} />,
    );
    expect(off).not.toMatch(/translateX/);
  });

  it("na montagem o botão não desliza (initial={false}): ligado já nasce em 18", () => {
    restoreMedia = stubReducedMotion(false);
    render(
      <MotionTree>
        <Harness initial />
      </MotionTree>,
    );
    expect(knobX()).toBe(18);
  });

  it("ligar desliza o botão pela mola: passa por valores entre 0 e 18 e termina em 18", async () => {
    restoreMedia = stubReducedMotion(false);
    render(
      <MotionTree>
        <Harness />
      </MotionTree>,
    );

    const seen = await recordStyle(knob(), "transform", 900, () =>
      fireEvent.click(getSwitch()),
    );

    const xs = seen.map((value) => translateOf(value, "X")?.value ?? 0);
    expect(xs.some((x) => x > 0 && x < 18)).toBe(true);
    await waitFor(() => expect(knobX()).toBeCloseTo(18, 0));
    expect(getSwitch()).toHaveAttribute("aria-checked", "true");
  });

  it("com movimento reduzido a troca é na hora: nenhum valor no meio, nos dois sentidos", async () => {
    restoreMedia = stubReducedMotion(true);
    render(
      <MotionTree>
        <Harness />
      </MotionTree>,
    );

    const ligar = await recordStyle(knob(), "transform", 400, () =>
      fireEvent.click(getSwitch()),
    );
    const desligar = await recordStyle(knob(), "transform", 400, () =>
      fireEvent.click(getSwitch()),
    );

    const xs = [...ligar, ...desligar].map(
      (value) => translateOf(value, "X")?.value ?? 0,
    );
    expect(xs.every((x) => x === 0 || x === 18)).toBe(true);
    expect(translateOf(ligar.at(-1) ?? "", "X")?.value).toBe(18);
    expect(knobX()).toBe(0);
  });
});
