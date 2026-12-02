import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { FiltersButton } from "./FiltersButton";

function renderButton(count: number, onClick = vi.fn()) {
  render(
    <TooltipProvider>
      <FiltersButton count={count} onClick={onClick} />
    </TooltipProvider>,
  );
  return onClick;
}

describe("FiltersButton", () => {
  it("sem filtro ativo: 'Filtros', sem badge", () => {
    renderButton(0);
    const button = screen.getByRole("button", { name: "Filtros" });
    expect(button).toHaveClass("size-12");
    expect(button.querySelector('span[aria-hidden="true"]')).toBeNull();
  });

  it("com filtros ativos: o nome acessível traz a contagem e o badge mostra o número", () => {
    renderButton(3);
    const button = screen.getByRole("button", { name: "Filtros (3 ativos)" });
    expect(button).toHaveTextContent("3");
  });

  it("o ícone é decorativo e o clique chama onClick", async () => {
    const user = userEvent.setup();
    const onClick = renderButton(0);
    const button = screen.getByRole("button", { name: "Filtros" });
    expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('FiltersButton variant="pill"', () => {
  function renderPill(count: number, onClick = vi.fn()) {
    render(
      <TooltipProvider>
        <FiltersButton count={count} onClick={onClick} variant="pill" />
      </TooltipProvider>,
    );
    return onClick;
  }

  it("sem filtro: pílula de 44 em card, ícone de 16, texto 'Filtros' e nenhum contador", () => {
    renderPill(0);
    const button = screen.getByRole("button", { name: "Filtros" });
    expect(button).toHaveClass(
      "h-11",
      "rounded-full",
      "gap-2",
      "pl-3.5",
      "pr-4",
      "bg-card",
      "text-foreground",
    );
    expect(button).not.toHaveClass("size-12", "bg-primary");
    expect(button).toHaveTextContent("Filtros");
    expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(button.querySelector("svg")).toHaveClass("size-4");
    expect(button.querySelector("[data-slot=filters-count]")).toBeNull();
  });

  it("com filtros: bg-primary e o contador de 20 dentro; o nome acessível traz a contagem", () => {
    renderPill(3);
    const button = screen.getByRole("button", { name: "Filtros (3 ativos)" });
    expect(button).toHaveClass("bg-primary", "text-primary-foreground");
    expect(button).not.toHaveClass("bg-card");
    const counter = button.querySelector("[data-slot=filters-count]");
    expect(counter).toHaveTextContent("3");
    expect(counter).toHaveAttribute("aria-hidden", "true");
    expect(counter).toHaveClass(
      "h-5",
      "min-w-5",
      "rounded-full",
      "bg-primary-foreground",
      "text-primary",
      "px-1.5",
    );
  });

  it("o singular e o número grande: 'Filtros (1 ativo)' e o contador cresce com o número", () => {
    renderPill(1);
    expect(
      screen.getByRole("button", { name: "Filtros (1 ativo)" }),
    ).toBeInTheDocument();
    cleanup();
    renderPill(120);
    expect(
      screen.getByRole("button", { name: "Filtros (120 ativos)" }),
    ).toHaveTextContent("120");
  });

  it("o clique e o teclado chamam onClick", async () => {
    const user = userEvent.setup();
    const onClick = renderPill(0);
    const button = screen.getByRole("button", { name: "Filtros" });
    await user.click(button);
    button.focus();
    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("sem `variant` continua o círculo de 48 de Passagens", () => {
    render(
      <TooltipProvider>
        <FiltersButton count={2} onClick={vi.fn()} />
      </TooltipProvider>,
    );
    const button = screen.getByRole("button", { name: "Filtros (2 ativos)" });
    expect(button).toHaveClass("size-12", "rounded-full", "bg-card");
    expect(button.querySelector("[data-slot=filters-count]")).toBeNull();
  });
});
