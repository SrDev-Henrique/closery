import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Select } from "./select";

const OPTIONS = [
  { value: "all", label: "Todas" },
  { value: "delivered", label: "Entregues" },
  { value: "inactive", label: "(inativo)", disabled: true },
];

describe("Select", () => {
  it("abre, mostra as opções e chama onValueChange com o valor escolhido", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Select
        label="Situação"
        value="all"
        options={OPTIONS}
        onValueChange={onValueChange}
      />,
    );

    expect(screen.getByRole("combobox")).toHaveAttribute(
      "aria-label",
      "Situação",
    );
    expect(screen.getByRole("combobox")).toHaveClass("h-11", "rounded-full");
    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: "Entregues" }));
    expect(onValueChange).toHaveBeenCalledWith("delivered");
  });

  it("não escolhe uma opção desabilitada", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Select
        label="Situação"
        value="all"
        options={OPTIONS}
        onValueChange={onValueChange}
      />,
    );
    await user.click(screen.getByRole("combobox"));
    const option = await screen.findByRole("option", { name: "(inativo)" });
    expect(option).toHaveAttribute("aria-disabled", "true");
    await user.click(option);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("mostra o placeholder quando não há valor e usa o painel de menu", async () => {
    const user = userEvent.setup();
    render(
      <Select
        label="Turno"
        value={null}
        options={[
          { value: "todos", label: "Todos os turnos" },
          { value: "um", label: "Turno 1" },
        ]}
        onValueChange={vi.fn()}
        placeholder="Todos os turnos"
        minWidth={320}
      />,
    );
    expect(screen.getByText("Todos os turnos")).toBeTruthy();
    await user.click(screen.getByRole("combobox"));
    const list = await screen.findByRole("listbox");
    expect(list.parentElement).toHaveClass("bg-menu", "shadow-menu", "p-1.5");
    expect(list.querySelector("[role=option]")).toHaveClass("min-h-[42px]");
  });

  it("o gatilho mantém o contorno de foco visível", () => {
    render(
      <Select
        label="Item"
        value="all"
        options={OPTIONS}
        onValueChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("combobox")).toHaveClass(
      "outline-none",
      "focus-visible:outline-solid",
    );
  });
});
