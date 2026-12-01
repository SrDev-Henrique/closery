import { render, screen } from "@testing-library/react";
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
