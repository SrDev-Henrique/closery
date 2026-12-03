import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BackLink } from "./BackLink";

const mocks = vi.hoisted(() => ({ router: { back: vi.fn(), push: vi.fn() } }));

vi.mock("next/navigation", () => ({ useRouter: () => mocks.router }));

function setHistoryLength(length: number) {
  vi.spyOn(window.history, "length", "get").mockReturnValue(length);
}

beforeEach(() => {
  mocks.router.back.mockReset();
  mocks.router.push.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

// As duas formas (o botão do cabeçalho e o link do fim da página) são o mesmo controle: mesma lógica.
describe.each(["text", "pill"] as const)("BackLink (%s)", (variant) => {
  it("volta para a página anterior quando há histórico", async () => {
    setHistoryLength(3);
    render(<BackLink variant={variant} />);
    await userEvent.click(screen.getByRole("link", { name: "Voltar" }));
    expect(mocks.router.back).toHaveBeenCalledTimes(1);
  });

  it("sem histórico (aba nova) o link leva para /entrar e não chama back()", async () => {
    setHistoryLength(1);
    render(<BackLink variant={variant} />);
    const link = screen.getByRole("link", { name: "Voltar" });
    expect(link).toHaveAttribute("href", "/entrar");
    await userEvent.click(link);
    expect(mocks.router.back).not.toHaveBeenCalled();
  });

  it("clique com Ctrl ou Shift (abrir em outra aba) segue o link e não chama back()", () => {
    setHistoryLength(3);
    render(<BackLink variant={variant} />);
    const link = screen.getByRole("link", { name: "Voltar" });
    for (const modifier of [
      { ctrlKey: true },
      { metaKey: true },
      { shiftKey: true },
      { altKey: true },
    ]) {
      expect(fireEvent.click(link, modifier)).toBe(true);
    }
    expect(mocks.router.back).not.toHaveBeenCalled();
  });

  it("sem JavaScript o href ainda é /entrar", () => {
    setHistoryLength(3);
    render(<BackLink variant={variant} />);
    expect(screen.getByRole("link", { name: "Voltar" })).toHaveAttribute(
      "href",
      "/entrar",
    );
  });
});

describe("BackLink (forma do botão)", () => {
  it("o ícone é decorativo: o nome do link é só Voltar", () => {
    setHistoryLength(1);
    const { container } = render(<BackLink variant="pill" />);
    expect(screen.getByRole("link", { name: "Voltar" })).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("sem a forma de botão não há ícone: é só o texto", () => {
    setHistoryLength(1);
    const { container } = render(<BackLink />);
    expect(container.querySelector("svg")).toBeNull();
  });
});
