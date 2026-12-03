import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { CadastroDialog } from "./CadastroDialog";

function Controlled({
  onOpenChange,
  description,
  locked,
}: {
  onOpenChange?: (open: boolean) => void;
  description?: string;
  locked?: boolean;
}) {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Abrir
      </button>
      <CadastroDialog
        open={open}
        onOpenChange={(next) => {
          onOpenChange?.(next);
          setOpen(next);
        }}
        title="Editar destino"
        description={description}
        locked={locked}
      >
        <label htmlFor="campo">Nome do destino</label>
        <input id="campo" defaultValue="Doca Norte" />
      </CadastroDialog>
    </>
  );
}

describe("CadastroDialog", () => {
  it("fechado não mostra o diálogo nem o conteúdo", () => {
    render(
      <CadastroDialog open={false} onOpenChange={vi.fn()} title="Novo destino">
        <input aria-label="Nome do destino" />
      </CadastroDialog>,
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Nome do destino")).not.toBeInTheDocument();
  });

  it("aberto, o diálogo se chama pelo título e mostra o conteúdo", async () => {
    render(<Controlled />);

    const dialog = await screen.findByRole("dialog", {
      name: "Editar destino",
    });
    expect(dialog).toContainElement(screen.getByLabelText("Nome do destino"));
  });

  it("a descrição só existe quando é dada", async () => {
    const { unmount } = render(<Controlled />);
    const without = await screen.findByRole("dialog", {
      name: "Editar destino",
    });
    expect(without).not.toHaveAccessibleDescription();
    unmount();

    render(<Controlled description="Vale para todos os setores." />);
    const withText = await screen.findByRole("dialog", {
      name: "Editar destino",
    });
    expect(withText).toHaveAccessibleDescription("Vale para todos os setores.");
  });

  it("Esc pede para fechar e o conteúdo desmonta", async () => {
    const onOpenChange = vi.fn();
    render(<Controlled onOpenChange={onOpenChange} />);
    await screen.findByRole("dialog", { name: "Editar destino" });

    await userEvent.keyboard("{Escape}");

    expect(onOpenChange).toHaveBeenCalledWith(false);
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(screen.queryByLabelText("Nome do destino")).not.toBeInTheDocument();
  });

  it("o botão 'Fechar' pede para fechar", async () => {
    const onOpenChange = vi.fn();
    render(<Controlled onOpenChange={onOpenChange} />);
    await screen.findByRole("dialog", { name: "Editar destino" });

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("reabrir começa do conteúdo salvo: o que foi digitado não volta", async () => {
    render(<Controlled />);
    const field = await screen.findByLabelText("Nome do destino");
    await userEvent.clear(field);
    await userEvent.type(field, "Outro nome");
    await userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    await userEvent.click(screen.getByRole("button", { name: "Abrir" }));

    expect(await screen.findByLabelText("Nome do destino")).toHaveValue(
      "Doca Norte",
    );
  });

  it("sem `locked`, clicar fora fecha", async () => {
    render(<Controlled />);
    await screen.findByRole("dialog", { name: "Editar destino" });

    const overlay = document.querySelector('[data-slot="dialog-overlay"]');
    expect(overlay).not.toBeNull();
    await userEvent.click(overlay as Element);

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  describe("com `locked` (o que aparece uma vez só)", () => {
    it("Esc não fecha nem avisa o pai", async () => {
      const onOpenChange = vi.fn();
      render(<Controlled locked onOpenChange={onOpenChange} />);
      await screen.findByRole("dialog", { name: "Editar destino" });

      await userEvent.keyboard("{Escape}");

      expect(onOpenChange).not.toHaveBeenCalled();
      expect(
        screen.getByRole("dialog", { name: "Editar destino" }),
      ).toBeInTheDocument();
    });

    it("clicar fora não fecha nem avisa o pai", async () => {
      const onOpenChange = vi.fn();
      render(<Controlled locked onOpenChange={onOpenChange} />);
      await screen.findByRole("dialog", { name: "Editar destino" });

      const overlay = document.querySelector('[data-slot="dialog-overlay"]');
      expect(overlay).not.toBeNull();
      await userEvent.click(overlay as Element);

      expect(onOpenChange).not.toHaveBeenCalled();
      expect(
        screen.getByRole("dialog", { name: "Editar destino" }),
      ).toBeInTheDocument();
    });

    it("o X continua fechando", async () => {
      const onOpenChange = vi.fn();
      render(<Controlled locked onOpenChange={onOpenChange} />);
      await screen.findByRole("dialog", { name: "Editar destino" });

      await userEvent.click(screen.getByRole("button", { name: "Fechar" }));

      expect(onOpenChange).toHaveBeenCalledWith(false);
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
    });
  });
});
