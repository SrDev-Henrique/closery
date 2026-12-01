import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { PRESS_SCALE_COUNTER } from "@/lib/motion";
import {
  MotionTree,
  scaleOf,
  stubReducedMotion,
  wait,
} from "../../../test/motion";
import { heightUnit, TOUCH_UNIT } from "../../../test/touchTargets";
import { QuantityCounter } from "./QuantityCounter";

const LABEL = "Rede de proteção";

// O contador é controlado: o pai guarda o valor, como no formulário.
function setup(props: { initial?: number; disabled?: boolean } = {}) {
  const onChange = vi.fn();
  const onCommit = vi.fn();
  function Harness() {
    const [value, setValue] = useState(props.initial ?? 0);
    return (
      <TooltipProvider>
        <QuantityCounter
          label={LABEL}
          unit="rolo"
          value={value}
          disabled={props.disabled}
          onChange={(next) => {
            setValue(next);
            onChange(next);
          }}
          onCommit={onCommit}
        />
      </TooltipProvider>
    );
  }
  render(<Harness />);
  return { onChange, onCommit };
}

const input = () =>
  screen.getByRole("textbox", { name: `Quantidade de ${LABEL}` });
const minus = () => screen.getByRole("button", { name: `Diminuir ${LABEL}` });
const plus = () => screen.getByRole("button", { name: `Aumentar ${LABEL}` });

function hover(element: HTMLElement) {
  fireEvent.pointerEnter(element, { pointerType: "mouse" });
  fireEvent.mouseEnter(element);
  fireEvent.pointerMove(element, { pointerType: "mouse" });
  fireEvent.mouseMove(element);
}

describe("QuantityCounter — Enter e foco", () => {
  it("Enter no campo grava como o blur e cancela o evento (sem envio implícito do form)", () => {
    const { onCommit } = setup({ initial: 3 });

    fireEvent.change(input(), { target: { value: "7" } });
    const notCancelled = fireEvent.keyDown(input(), { key: "Enter" });

    expect(notCancelled).toBe(false);
    expect(onCommit).toHaveBeenCalledWith(7);
  });

  it("outras teclas não são canceladas", () => {
    setup();
    expect(fireEvent.keyDown(input(), { key: "a" })).toBe(true);
  });

  it("os botões de passo usam contorno de 2px no foco, sem ring", () => {
    setup();
    for (const button of [minus(), plus()]) {
      expect(button).toHaveClass(
        "focus-visible:outline-2",
        "focus-visible:outline-solid",
        "focus-visible:outline-foreground",
        "focus-visible:outline-offset-2",
      );
      expect(button.className).not.toMatch(/focus-visible:ring/);
    }
  });
});

describe("QuantityCounter — pílula do handoff de passagem", () => {
  it("a pílula é de 48px em accent, com padding 4, em todas as larguras (PD-E16)", () => {
    setup();

    const pill = minus().parentElement;
    expect(pill).toHaveClass("h-12", "rounded-full", "bg-accent", "p-1");
    expect(pill?.className).not.toMatch(/max-md:h-/);
  });

  it("os botões têm 40px de desenho e 44px de área abaixo de 860px (::after de 2px por lado)", () => {
    setup();

    for (const button of [minus(), plus()]) {
      expect(button).toHaveClass(
        "size-10",
        "rounded-full",
        "border-0",
        "max-md:relative",
        "max-md:after:absolute",
        "max-md:after:-inset-0.5",
      );
      expect(button.className).not.toMatch(/max-md:size-/);
    }
  });

  it("o − é transparente e o + é a tinta primária", () => {
    setup();

    expect(minus()).toHaveClass("bg-transparent");
    expect(plus()).toHaveClass("bg-primary", "text-primary-foreground");
  });

  it("o valor é Satoshi 900/20 e fica em muted-foreground enquanto é 0", async () => {
    setup();

    expect(input()).toHaveClass(
      "w-14",
      "font-heading",
      "md:text-[20px]",
      "font-black",
      "tabular-nums",
      "text-muted-foreground",
    );
    await userEvent.click(plus());
    expect(input()).toHaveClass("text-foreground");
    expect(input()).not.toHaveClass("text-muted-foreground");
  });

  it("a unidade fica ao lado, com 52px no mínimo", () => {
    setup();

    expect(screen.getByText(/^rol/)).toHaveClass("min-w-[52px]", "text-[14px]");
  });
});

describe("QuantityCounter — aperto dos botões (PRESS_SCALE_COUNTER)", () => {
  let restoreMedia: () => void = () => {};

  afterEach(() => {
    restoreMedia();
    restoreMedia = () => {};
  });

  function mount(initial = 3) {
    function Harness() {
      const [value, setValue] = useState(initial);
      return (
        <MotionTree>
          <TooltipProvider>
            <QuantityCounter
              label={LABEL}
              unit="rolo"
              value={value}
              onChange={setValue}
            />
          </TooltipProvider>
        </MotionTree>
      );
    }
    render(<Harness />);
  }

  const press = (element: HTMLElement) =>
    fireEvent.pointerDown(element, { pointerType: "mouse", button: 0 });
  const release = (element: HTMLElement) =>
    fireEvent.pointerUp(element, { pointerType: "mouse", button: 0 });

  it("o + encolhe até 0,9 ao apertar e volta ao soltar", async () => {
    restoreMedia = stubReducedMotion(false);
    mount();

    expect(PRESS_SCALE_COUNTER).toBe(0.9);
    press(plus());
    await waitFor(() =>
      expect(scaleOf(plus().style.transform)).toBe(PRESS_SCALE_COUNTER),
    );
    release(plus());
    await waitFor(() => expect(plus().style.transform).toBe("none"));
  });

  it("o − também encolhe até 0,9", async () => {
    restoreMedia = stubReducedMotion(false);
    mount();

    press(minus());
    await waitFor(() =>
      expect(scaleOf(minus().style.transform)).toBe(PRESS_SCALE_COUNTER),
    );
    release(minus());
    await waitFor(() => expect(minus().style.transform).toBe("none"));
  });

  it("com movimento reduzido nenhum dos dois encolhe, e o clique continua valendo", async () => {
    restoreMedia = stubReducedMotion(true);
    mount();

    press(plus());
    await wait(250);
    expect(plus().style.transform).toBe("");
    release(plus());
    fireEvent.click(plus());
    expect(input()).toHaveValue("4");
  });
});

describe("QuantityCounter", () => {
  it("começa em 0 (nunca em branco), com a unidade ao lado e o grupo nomeado", () => {
    setup();

    expect(input()).toHaveValue("0");
    expect(screen.getByText("rolo")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: LABEL })).toBeInTheDocument();
  });

  it("+ e − mudam o valor e salvam já (onChange e onCommit)", async () => {
    const { onChange, onCommit } = setup({ initial: 3 });

    await userEvent.click(plus());
    expect(input()).toHaveValue("4");
    await userEvent.click(minus());
    await userEvent.click(minus());

    expect(input()).toHaveValue("2");
    expect(onChange.mock.calls.map(([value]) => value)).toEqual([4, 3, 2]);
    expect(onCommit.mock.calls.map(([value]) => value)).toEqual([4, 3, 2]);
  });

  it("− trava em 0", async () => {
    const { onChange } = setup({ initial: 0 });

    expect(minus()).toBeDisabled();
    await userEvent.click(minus());
    expect(onChange).not.toHaveBeenCalled();
    expect(input()).toHaveValue("0");
  });

  it("+ trava em 99.999", async () => {
    const { onChange } = setup({ initial: 99_999 });

    expect(plus()).toBeDisabled();
    await userEvent.click(plus());
    expect(onChange).not.toHaveBeenCalled();
    expect(minus()).toBeEnabled();
  });

  it("digitar substitui o valor (o campo seleciona tudo ao receber foco)", async () => {
    const { onChange } = setup({ initial: 8 });

    await userEvent.click(input());
    await userEvent.keyboard("12");

    expect(input()).toHaveValue("12");
    expect(onChange).toHaveBeenLastCalledWith(12);
  });

  it("letras e símbolos são ignorados e nunca viram NaN", async () => {
    const { onChange } = setup({ initial: 5 });

    await userEvent.click(input());
    await userEvent.keyboard("abc-.,");

    expect(onChange).not.toHaveBeenCalled();
    expect(input()).not.toHaveValue("NaN");
  });

  it("zeros à esquerda somem: 007 vira 7", async () => {
    const { onChange } = setup({ initial: 1 });

    await userEvent.click(input());
    await userEvent.keyboard("007");

    expect(input()).toHaveValue("7");
    expect(onChange).toHaveBeenLastCalledWith(7);
  });

  it("aceita no máximo 5 dígitos", async () => {
    setup({ initial: 1 });

    await userEvent.click(input());
    await userEvent.keyboard("1234567");

    expect(input()).toHaveValue("12345");
  });

  it("campo vazio ao sair vira 0 e esse 0 é salvo", async () => {
    const { onChange, onCommit } = setup({ initial: 6 });

    await userEvent.clear(input());
    expect(input()).toHaveValue("");
    // Esvaziar enquanto digita não salva nada.
    expect(onCommit).not.toHaveBeenCalled();

    await userEvent.tab();

    expect(input()).toHaveValue("0");
    expect(onChange).toHaveBeenLastCalledWith(0);
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onCommit).toHaveBeenCalledWith(0);
  });

  it("sair do campo depois de digitar salva o valor digitado", async () => {
    const { onCommit } = setup({ initial: 0 });

    await userEvent.click(input());
    await userEvent.keyboard("5");
    await userEvent.tab();

    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onCommit).toHaveBeenCalledWith(5);
  });

  it("passar pelo campo sem digitar não salva nada", async () => {
    const { onChange, onCommit } = setup({ initial: 4 });

    await userEvent.click(input());
    await userEvent.tab();

    expect(onChange).not.toHaveBeenCalled();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("desabilitado trava os três controles", () => {
    setup({ initial: 3, disabled: true });

    expect(minus()).toBeDisabled();
    expect(plus()).toBeDisabled();
    expect(input()).toBeDisabled();
  });

  it("o campo tem alvo de 44px no celular e texto de 16px (os botões ganham a área por ::after)", () => {
    setup();

    expect(heightUnit(input().className, "max-md:")).toBe(TOUCH_UNIT);
    expect(input()).toHaveClass(
      "font-heading",
      "text-base",
      "md:text-[20px]",
      "tabular-nums",
      "text-center",
    );
    expect(input()).toHaveAttribute("inputmode", "numeric");
  });

  it("mostra os tooltips 'Diminuir' e 'Aumentar'", async () => {
    setup({ initial: 2 });
    expect(screen.queryByText("Aumentar")).not.toBeInTheDocument();

    hover(plus());
    await waitFor(() =>
      expect(screen.getByText("Aumentar")).toBeInTheDocument(),
    );
    hover(minus());
    await waitFor(() =>
      expect(screen.getByText("Diminuir")).toBeInTheDocument(),
    );
  });
});
