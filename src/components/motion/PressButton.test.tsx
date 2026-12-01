import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PRESS_SCALE, PRESS_SCALE_ICON } from "@/lib/motion";
import {
  MotionTree,
  scaleOf,
  stubReducedMotion,
  wait,
} from "../../../test/motion";
import { PressButton } from "./PressButton";

// O aperto do elemento de todo `Button` e do botão de filtros: encolhe para `pressScale` (padrão
// PRESS_SCALE) na mola `press` e volta ao soltar. O jsdom não tem Web Animations: o Motion anima em JS e
// escreve o `transform` no style.
describe("PressButton — pressScale", () => {
  let restoreMedia: () => void = () => {};

  afterEach(() => {
    restoreMedia();
    restoreMedia = () => {};
  });

  function press(element: HTMLElement) {
    fireEvent.pointerDown(element, { pointerType: "mouse", button: 0 });
  }

  function release(element: HTMLElement) {
    fireEvent.pointerUp(element, { pointerType: "mouse", button: 0 });
  }

  it("sem pressScale encolhe para PRESS_SCALE (0,97) e volta ao soltar", async () => {
    restoreMedia = stubReducedMotion(false);
    render(
      <MotionTree>
        <PressButton>Entregar turno</PressButton>
      </MotionTree>,
    );
    const button = screen.getByRole("button", { name: "Entregar turno" });

    press(button);
    await waitFor(() =>
      expect(scaleOf(button.style.transform)).toBe(PRESS_SCALE),
    );
    release(button);
    await waitFor(() => expect(button.style.transform).toBe("none"));
  });

  it("com pressScale encolhe até ele (0,94 no botão de ícone)", async () => {
    restoreMedia = stubReducedMotion(false);
    render(
      <MotionTree>
        <PressButton pressScale={PRESS_SCALE_ICON} aria-label="Filtros" />
      </MotionTree>,
    );
    const button = screen.getByRole("button", { name: "Filtros" });

    press(button);
    await waitFor(() =>
      expect(scaleOf(button.style.transform)).toBe(PRESS_SCALE_ICON),
    );
    release(button);
    await waitFor(() => expect(button.style.transform).toBe("none"));
  });

  it("o pressScale não vira atributo do DOM", () => {
    render(
      <MotionTree>
        <PressButton pressScale={0.9}>Salvar</PressButton>
      </MotionTree>,
    );
    const button = screen.getByRole("button", { name: "Salvar" });
    expect(button.getAttributeNames().join(" ")).not.toMatch(/pressscale/i);
    expect(button).toHaveAttribute("data-press", "motion");
  });

  it("valor fora de (0, 1] (0, negativo, 2, NaN) cai no padrão em vez de sumir ou crescer", async () => {
    restoreMedia = stubReducedMotion(false);
    for (const bad of [0, -1, 2, Number.NaN]) {
      const { unmount } = render(
        <MotionTree>
          <PressButton pressScale={bad}>Salvar</PressButton>
        </MotionTree>,
      );
      const button = screen.getByRole("button", { name: "Salvar" });
      press(button);
      await waitFor(() =>
        expect(scaleOf(button.style.transform), String(bad)).toBe(PRESS_SCALE),
      );
      release(button);
      unmount();
    }
  });

  it("com movimento reduzido não encolhe, mesmo com pressScale, e o clique continua valendo", async () => {
    restoreMedia = stubReducedMotion(true);
    const onClick = vi.fn();
    render(
      <MotionTree>
        <PressButton pressScale={PRESS_SCALE_ICON} onClick={onClick}>
          Filtros
        </PressButton>
      </MotionTree>,
    );
    const button = screen.getByRole("button", { name: "Filtros" });

    press(button);
    await wait(250);
    expect(button.style.transform).toBe("");
    release(button);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("gatilho de popup (aria-haspopup) não encolhe nem com pressScale", async () => {
    restoreMedia = stubReducedMotion(false);
    render(
      <MotionTree>
        <PressButton pressScale={PRESS_SCALE_ICON} aria-haspopup="menu">
          Mais ações
        </PressButton>
      </MotionTree>,
    );
    const button = screen.getByRole("button", { name: "Mais ações" });

    press(button);
    await wait(250);
    expect(button.style.transform).toBe("");
    release(button);
  });

  it("no servidor é um <button> com data-press e sem estilo inline (nada anima na hidratação)", () => {
    const html = renderToString(
      <MotionTree>
        <PressButton pressScale={PRESS_SCALE_ICON}>Filtros</PressButton>
      </MotionTree>,
    );
    expect(html).toMatch(/^<button[^>]*data-press="motion"/);
    expect(html).not.toContain("style=");
    expect(html).not.toMatch(/pressscale/i);
  });
});
