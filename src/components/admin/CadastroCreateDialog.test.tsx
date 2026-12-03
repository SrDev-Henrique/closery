import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { CadastroCreateDialog } from "./CadastroCreateDialog";

function setup(
  props: Partial<Parameters<typeof CadastroCreateDialog>[0]> = {},
) {
  render(
    <CadastroCreateDialog title="Novo destino" {...props}>
      {(close) => (
        <div>
          <label htmlFor="campo">Nome do destino</label>
          <input id="campo" />
          <button type="button" onClick={close}>
            Criar destino
          </button>
        </div>
      )}
    </CadastroCreateDialog>,
  );
}

describe("CadastroCreateDialog", () => {
  it("o botão leva o título e o modal só abre ao clicar", async () => {
    setup();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Novo destino" }));

    const dialog = await screen.findByRole("dialog", { name: "Novo destino" });
    expect(dialog).toContainElement(screen.getByLabelText("Nome do destino"));
  });

  it("no vazio o botão tem o próprio rótulo e abre o mesmo modal", async () => {
    setup({ trigger: "empty", label: "Criar o primeiro destino" });

    expect(
      screen.queryByRole("button", { name: "Novo destino" }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Criar o primeiro destino" }),
    );

    expect(
      await screen.findByRole("dialog", { name: "Novo destino" }),
    ).toBeInTheDocument();
  });

  it("o gatilho do celular tem o mesmo nome e abre o mesmo modal", async () => {
    setup({ trigger: "hero-mobile" });

    await userEvent.click(screen.getByRole("button", { name: "Novo destino" }));

    const dialog = await screen.findByRole("dialog", { name: "Novo destino" });
    expect(dialog).toContainElement(screen.getByLabelText("Nome do destino"));
  });

  it("a descrição vira a linha sob o título do modal", async () => {
    setup({ description: "ULD" });

    await userEvent.click(screen.getByRole("button", { name: "Novo destino" }));

    expect(
      await screen.findByRole("dialog", { name: "Novo destino" }),
    ).toHaveAccessibleDescription("ULD");
  });

  it("a função recebida fecha o modal", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Novo destino" }));
    await screen.findByRole("dialog", { name: "Novo destino" });

    await userEvent.click(
      screen.getByRole("button", { name: "Criar destino" }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("Esc fecha, devolve o foco ao botão e a próxima abertura começa vazia", async () => {
    setup();
    const trigger = screen.getByRole("button", { name: "Novo destino" });
    await userEvent.click(trigger);
    await userEvent.type(
      await screen.findByLabelText("Nome do destino"),
      "Doca",
    );

    await userEvent.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(trigger).toHaveFocus());

    await userEvent.click(trigger);

    expect(await screen.findByLabelText("Nome do destino")).toHaveValue("");
  });
});
