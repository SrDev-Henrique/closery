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
      ariaLabel="Filtros das solicitações"
      clearLabel="Limpar"
      clearDisabled={false}
      onClear={onClear}
      confirmLabel="Ver 12 solicitações"
      {...props}
    >
      <p>Conteúdo da seção</p>
    </FilterSheet>,
  );
  return { onOpenChange, onClear };
}

const popup = () =>
  screen.getByRole("dialog", { name: "Filtros das solicitações" });

describe("FilterSheet: a largura", () => {
  it("sem `width` é a pele de hoje (Passagens): 86% e nada de 640", () => {
    renderSheet();
    expect(popup()).toHaveClass("max-h-[86%]", "rounded-t-[32px]");
    expect(popup()).not.toHaveClass("md:max-w-[640px]");
    expect(popup()).not.toHaveClass("max-md:max-h-[88%]");
    expect(popup()).toHaveAttribute("data-width", "default");
  });

  it('width="default" explícito é igual a omitir', () => {
    renderSheet({ width: "default" });
    expect(popup()).toHaveClass("max-h-[86%]");
    expect(popup()).not.toHaveClass("md:max-w-[640px]");
  });

  it("wide: largura total e 88% abaixo de 860; 640 centrado na janela e calc(100% - 48px) de md em diante", () => {
    renderSheet({ width: "wide" });
    expect(popup()).toHaveAttribute("data-width", "wide");
    expect(popup()).toHaveClass(
      "max-md:max-h-[88%]",
      "md:max-h-[calc(100%-48px)]",
      "md:max-w-[640px]",
      "md:mx-auto",
    );
    expect(popup()).not.toHaveClass("max-h-[86%]");
  });

  it("wide continua preso embaixo, com o raio de 32 em cima, a sombra do sheet e sem borda", () => {
    renderSheet({ width: "wide" });
    expect(popup()).toHaveAttribute("data-side", "bottom");
    expect(popup()).toHaveClass(
      "rounded-t-[32px]",
      "border-0",
      "bg-card",
      "shadow-sheet",
      "p-0",
      "gap-0",
    );
  });

  it("wide fechado não desenha nada", () => {
    renderSheet({ width: "wide", open: false });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText("Conteúdo da seção")).not.toBeInTheDocument();
  });
});

describe("FilterSheet wide: o comportamento é o mesmo", () => {
  it("título, corpo e rodapé", () => {
    renderSheet({ width: "wide" });
    expect(screen.getByText("Filtros")).toBeInTheDocument();
    expect(screen.getByText("Conteúdo da seção")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Ver 12 solicitações" }),
    ).toBeInTheDocument();
  });

  it("Esc, fechar e o botão de confirmação fecham", async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderSheet({ width: "wide" });

    await user.keyboard("{Escape}");
    expect(onOpenChange.mock.calls[0]?.[0]).toBe(false);

    await user.click(screen.getByRole("button", { name: "Fechar filtros" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);

    onOpenChange.mockClear();
    await user.click(
      screen.getByRole("button", { name: "Ver 12 solicitações" }),
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("'Limpar' chama onClear; sem filtro fica aria-disabled e não chama", async () => {
    const user = userEvent.setup();
    const { onClear } = renderSheet({ width: "wide" });
    await user.click(screen.getByRole("button", { name: "Limpar" }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it("clearDisabled: aria-disabled, focável e sem chamar onClear", async () => {
    const user = userEvent.setup();
    const { onClear } = renderSheet({ width: "wide", clearDisabled: true });
    const clear = screen.getByRole("button", { name: "Limpar" });
    expect(clear).toHaveAttribute("aria-disabled", "true");
    await user.click(clear);
    expect(onClear).not.toHaveBeenCalled();
  });
});

describe("FilterSheet: confirmLabel aceita nós (SE-E23)", () => {
  it("um nó com marcação vira o nome do botão e continua só fechando", async () => {
    const user = userEvent.setup();
    const { onOpenChange, onClear } = renderSheet({
      width: "wide",
      confirmLabel: (
        <>
          <span>Ver </span>
          <strong>20</strong>
          <span> solicitações</span>
        </>
      ),
    });
    const confirm = screen.getByRole("button", {
      name: /^Ver\s*20\s*solicitações$/,
    });
    expect(confirm.querySelector("strong")).toHaveTextContent("20");

    await user.click(confirm);

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onClear).not.toHaveBeenCalled();
  });

  it("dois rótulos por largura: os dois ficam no DOM (o CSS esconde um) e o botão é um só", () => {
    renderSheet({
      width: "wide",
      confirmLabel: (
        <>
          <span className="max-md:hidden">Ver 20 solicitações</span>
          <span className="md:hidden">Ver 12 solicitações</span>
        </>
      ),
    });
    const confirm = screen
      .getAllByRole("button")
      .find((button) => button.textContent?.includes("Ver 20"));
    expect(confirm).toBeDefined();
    expect(confirm?.querySelector(".max-md\\:hidden")).toBeInTheDocument();
    expect(confirm?.querySelector(".md\\:hidden")).toBeInTheDocument();
  });
});
