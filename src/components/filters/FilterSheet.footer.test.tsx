import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { FilterSheet } from "./FilterSheet";

function hover(element: HTMLElement) {
  fireEvent.pointerEnter(element, { pointerType: "mouse" });
  fireEvent.mouseEnter(element);
  fireEvent.pointerMove(element, { pointerType: "mouse" });
  fireEvent.mouseMove(element);
}

function view(
  props: Partial<Parameters<typeof FilterSheet>[0]> = {},
  handlers = { onOpenChange: vi.fn(), onClear: vi.fn() },
) {
  return (
    <TooltipProvider>
      <FilterSheet
        open
        onOpenChange={handlers.onOpenChange}
        title="Filtros"
        ariaLabel="Filtros do histórico"
        clearLabel="Limpar"
        clearDisabled={false}
        onClear={handlers.onClear}
        confirmLabel="Ver 19 passagens"
        {...props}
      >
        <p>corpo</p>
      </FilterSheet>
    </TooltipProvider>
  );
}

describe("FilterSheet: rodapé e fechar", () => {
  it("'Limpar' e 'Ver N' em 15px e 52px de altura (nunca o text-base de 16px)", () => {
    render(view());
    for (const name of ["Limpar", "Ver 19 passagens"]) {
      const button = screen.getByRole("button", { name });
      expect(button).toHaveClass("h-[52px]", "text-[15px]", "font-bold");
      expect(button).not.toHaveClass("text-base");
    }
  });

  it("com filtro ativo, 'Limpar' chama onClear e não tem aria-disabled", async () => {
    const user = userEvent.setup();
    const handlers = { onOpenChange: vi.fn(), onClear: vi.fn() };
    render(view({ clearDisabled: false }, handlers));
    const clear = screen.getByRole("button", { name: "Limpar" });
    expect(clear).not.toHaveAttribute("aria-disabled");
    await user.click(clear);
    expect(handlers.onClear).toHaveBeenCalledTimes(1);
  });

  it("sem filtro, 'Limpar' é aria-disabled a .45, continua focável e não chama onClear", async () => {
    const user = userEvent.setup();
    const handlers = { onOpenChange: vi.fn(), onClear: vi.fn() };
    render(view({ clearDisabled: true }, handlers));
    const clear = screen.getByRole("button", { name: "Limpar" });
    expect(clear).toHaveAttribute("aria-disabled", "true");
    expect(clear).not.toBeDisabled();
    expect(clear).toHaveClass("aria-disabled:opacity-45");
    expect(clear).not.toHaveClass("opacity-45");

    await user.click(clear);
    clear.focus();
    expect(clear).toHaveFocus();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(handlers.onClear).not.toHaveBeenCalled();
    expect(handlers.onOpenChange).not.toHaveBeenCalled();
  });

  it("o estado desabilitado segue a prop (volta a limpar quando surge um filtro)", async () => {
    const user = userEvent.setup();
    const handlers = { onOpenChange: vi.fn(), onClear: vi.fn() };
    const { rerender } = render(view({ clearDisabled: true }, handlers));
    expect(screen.getByRole("button", { name: "Limpar" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    rerender(view({ clearDisabled: false }, handlers));
    const clear = screen.getByRole("button", { name: "Limpar" });
    expect(clear).not.toHaveAttribute("aria-disabled");
    await user.click(clear);
    expect(handlers.onClear).toHaveBeenCalledTimes(1);
  });

  it("'Nenhuma passagem' e 'Ver N' fecham a folha", async () => {
    const user = userEvent.setup();
    const handlers = { onOpenChange: vi.fn(), onClear: vi.fn() };
    render(view({ confirmLabel: "Nenhuma passagem" }, handlers));
    await user.click(screen.getByRole("button", { name: "Nenhuma passagem" }));
    expect(handlers.onOpenChange).toHaveBeenCalledWith(false);
  });

  it("o fechar mantém o aria-label, o alvo de 44px e ganha o tooltip 'Fechar filtros'", async () => {
    render(view());
    const close = screen.getByRole("button", { name: "Fechar filtros" });
    expect(close).toHaveClass("size-11");
    expect(screen.queryByText("Fechar filtros")).not.toBeInTheDocument();

    hover(close);
    await waitFor(() =>
      expect(screen.getByText("Fechar filtros")).toBeInTheDocument(),
    );
  });

  it("o véu é o bg-scrim e desliga o desfoque do Sheet (a variante supports-, que vence o blur-xs)", () => {
    render(view());
    const scrim = document.body.querySelector('[data-slot="sheet-overlay"]');
    const classes = (scrim?.className ?? "").split(" ");
    expect(classes).toContain("bg-scrim");
    expect(classes).not.toContain("bg-black/10");
    expect(classes).toContain("supports-backdrop-filter:backdrop-blur-none");
    expect(classes).not.toContain("supports-backdrop-filter:backdrop-blur-xs");
  });

  it("o painel não tem a borda de cima do Sheet (a variante data-[side=bottom]:border-t vence o border-0)", () => {
    render(view());
    const panel = screen.getByRole("dialog", { name: "Filtros do histórico" });
    expect(panel).toHaveClass("data-[side=bottom]:border-t-0", "border-0");
  });

  it("o fechar fecha pelo clique", async () => {
    const user = userEvent.setup();
    const handlers = { onOpenChange: vi.fn(), onClear: vi.fn() };
    render(view({}, handlers));
    await user.click(screen.getByRole("button", { name: "Fechar filtros" }));
    expect(handlers.onOpenChange).toHaveBeenCalledWith(false);
  });
});
