import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PRESS_SCALE } from "@/lib/motion";
import {
  MotionTree,
  scaleOf,
  stubReducedMotion,
  wait,
} from "../../../test/motion";
import { Button } from "./button";

describe("Button — danger-solid, accent e os tamanhos pill-sm e pill-dialog (handoff #5)", () => {
  it("danger-solid pill-dialog: botão sólido de 48px com o texto do cartão", () => {
    render(
      <Button variant="danger-solid" size="pill-dialog">
        Cancelar solicitação
      </Button>,
    );
    const button = screen.getByRole("button", {
      name: "Cancelar solicitação",
    });
    expect(button).toHaveClass(
      "bg-danger-foreground",
      "text-card",
      "hover:brightness-[1.08]",
      "h-12",
      "px-5",
      "rounded-full",
    );
    expect(button).not.toHaveClass("bg-danger", "disabled:opacity-50");
  });

  it("danger-solid desabilitado (a .45, como o 'Cancelar solicitação' sem texto) não dispara onClick", async () => {
    const onClick = vi.fn();
    render(
      <Button variant="danger-solid" size="pill-sm" disabled onClick={onClick}>
        Cancelar solicitação
      </Button>,
    );
    const button = screen.getByRole("button", {
      name: "Cancelar solicitação",
    });
    expect(button).toBeDisabled();
    expect(button).toHaveClass("disabled:opacity-45");
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("danger-solid habilitado dispara onClick uma vez", async () => {
    const onClick = vi.fn();
    render(
      <Button variant="danger-solid" size="pill-dialog" onClick={onClick}>
        Apagar comentário
      </Button>,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Apagar comentário" }),
    );
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("accent pill-dialog (o 'Voltar' dos diálogos) dispara onClick e fica acessível", async () => {
    const onClick = vi.fn();
    render(
      <Button variant="accent" size="pill-dialog" onClick={onClick}>
        Voltar
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Voltar" });
    expect(button).toHaveClass("bg-accent", "text-foreground", "h-12");
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("accent desabilitado não dispara onClick e fica a .50 da base", async () => {
    const onClick = vi.fn();
    render(
      <Button variant="accent" size="pill-sm" disabled onClick={onClick}>
        Fechar
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Fechar" });
    expect(button).toBeDisabled();
    expect(button).toHaveClass("disabled:opacity-50", "h-11");
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("pill-sm leva o ícone de 16px da base (o 'Ver todas as solicitações' com ArrowLeft), sem classe de tamanho própria", () => {
    render(
      <Button variant="surface" size="pill-sm" className="pl-3">
        <svg aria-hidden="true" data-testid="icone" />
        Ver todas as solicitações
      </Button>,
    );
    const button = screen.getByRole("button", {
      name: "Ver todas as solicitações",
    });
    expect(button).toHaveClass("pl-3", "px-[18px]", "gap-2", "h-11");
    expect(button.className).toContain("[&_svg:not([class*='size-'])]:size-4");
    expect(button.className).not.toContain("size-[18px]");
  });
});

describe("Button", () => {
  it("renderiza o rótulo como botão acessível", () => {
    render(<Button>Entregar turno</Button>);
    expect(
      screen.getByRole("button", { name: "Entregar turno" }),
    ).toBeInTheDocument();
  });

  it("dispara onClick ao clicar", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Salvar</Button>);
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("desabilitado não dispara onClick", async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Salvar
      </Button>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(onClick).not.toHaveBeenCalled();
  });
});

// O aperto (emenda do Motion): o elemento do Button é o PressButton, que encolhe para PRESS_SCALE na
// mola `press`. O jsdom não tem Web Animations: o Motion anima em JS e escreve o `transform` no style.
describe("Button — aperto (Motion)", () => {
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

  it("no servidor é um <button> com data-press e sem estilo inline (nada anima na hidratação)", () => {
    const html = renderToString(
      <MotionTree>
        <Button>Entregar turno</Button>
      </MotionTree>,
    );
    expect(html).toMatch(/^<button[^>]*data-press="motion"/);
    expect(html).not.toContain("style=");
  });

  it("todo Button marca data-press (o aperto de CSS do buttonVariants fica só para o <Link> cru)", () => {
    render(<Button>Salvar</Button>);
    expect(screen.getByRole("button", { name: "Salvar" })).toHaveAttribute(
      "data-press",
      "motion",
    );
  });

  it("apertado encolhe para PRESS_SCALE e volta ao soltar", async () => {
    restoreMedia = stubReducedMotion(false);
    render(
      <MotionTree>
        <Button>Entregar turno</Button>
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

  it("com movimento reduzido não encolhe, e o clique continua valendo", async () => {
    restoreMedia = stubReducedMotion(true);
    const onClick = vi.fn();
    render(
      <MotionTree>
        <Button onClick={onClick}>Salvar</Button>
      </MotionTree>,
    );
    const button = screen.getByRole("button", { name: "Salvar" });

    press(button);
    await wait(250);
    expect(button.style.transform).toBe("");
    release(button);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("gatilho de popup (aria-haspopup) não encolhe: responde só com a cor", async () => {
    restoreMedia = stubReducedMotion(false);
    render(
      <MotionTree>
        <Button aria-haspopup="menu">Mais ações</Button>
      </MotionTree>,
    );
    const button = screen.getByRole("button", { name: "Mais ações" });

    press(button);
    await wait(250);
    expect(button.style.transform).toBe("");
    release(button);
  });
});
