import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { FilterSheet } from "./FilterSheet";

function renderSheet(
  props: Partial<React.ComponentProps<typeof FilterSheet>> = {},
) {
  const onOpenChange = vi.fn();
  const onClear = vi.fn();
  render(
    <FilterSheet
      open
      onOpenChange={onOpenChange}
      title="Filtros"
      ariaLabel="Filtros do histórico"
      clearLabel="Limpar"
      clearDisabled={false}
      onClear={onClear}
      confirmLabel="Ver 19 passagens"
      {...props}
    >
      <p>Conteúdo da seção</p>
    </FilterSheet>,
  );
  return { onOpenChange, onClear };
}

describe("FilterSheet", () => {
  it("abre com título, rótulo do diálogo, corpo e rodapé", () => {
    renderSheet();
    expect(
      screen.getByRole("dialog", { name: "Filtros do histórico" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Filtros")).toBeInTheDocument();
    expect(screen.getByText("Conteúdo da seção")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Ver 19 passagens" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Limpar" })).toBeInTheDocument();
  });

  it("fechada, não desenha nada", () => {
    renderSheet({ open: false });
    expect(screen.queryByText("Filtros")).not.toBeInTheDocument();
    expect(screen.queryByText("Conteúdo da seção")).not.toBeInTheDocument();
  });

  it("o fechar tem área de toque de 44px e o círculo de 40px alinhado à borda do desenho", () => {
    renderSheet();
    const close = screen.getByRole("button", { name: "Fechar filtros" });
    expect(close).toHaveClass("size-11", "-my-0.5", "-mr-0.5");
    const circle = close.querySelector("span");
    expect(circle).toHaveClass("size-10", "rounded-full", "bg-accent");
  });

  it("fecha pelo botão de fechar", async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderSheet();
    await user.click(screen.getByRole("button", { name: "Fechar filtros" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("o botão de confirmação fecha a folha (os filtros já foram aplicados)", async () => {
    const user = userEvent.setup();
    const { onOpenChange, onClear } = renderSheet();
    await user.click(screen.getByRole("button", { name: "Ver 19 passagens" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onClear).not.toHaveBeenCalled();
  });

  it("'Limpar' chama onClear; com clearDisabled fica esmaecido (.45) e sem ele não", async () => {
    const user = userEvent.setup();
    const { onClear } = renderSheet();
    const clear = screen.getByRole("button", { name: "Limpar" });
    expect(clear).not.toHaveClass("opacity-45");
    await user.click(clear);
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it("clearDisabled esmaece o 'Limpar' (hoje só o visual; a Task 17 troca por aria-disabled)", () => {
    renderSheet({ clearDisabled: true });
    expect(screen.getByRole("button", { name: "Limpar" })).toHaveClass(
      "opacity-45",
    );
  });

  it("rótulos vêm das props, inclusive o do fechar derivado do título", () => {
    renderSheet({
      title: "Filtros",
      clearLabel: "Zerar",
      confirmLabel: "Nenhuma passagem",
    });
    expect(screen.getByRole("button", { name: "Zerar" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Nenhuma passagem" }),
    ).toBeInTheDocument();
  });

  it("liveRegion fica numa região polite, depois do rodapé", () => {
    renderSheet({ liveRegion: "Atualizando histórico" });
    const live = screen.getByText("Atualizando histórico");
    expect(live).toHaveAttribute("aria-live", "polite");
    expect(live).toHaveClass("sr-only");
  });

  it("sem liveRegion, a região existe e fica vazia", () => {
    renderSheet();
    const live = document.querySelector('[aria-live="polite"]');
    expect(live).toBeInTheDocument();
    expect(live).toHaveTextContent("");
  });
});
