import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { MotionTree } from "../../../test/motion";
import { pickOption } from "../../../test/pickOption";
import { SelectField } from "./SelectField";

const options = [
  { value: "unidade", label: "Unidade" },
  { value: "rolo", label: "Rolo" },
  { value: "outro", label: "Outro…" },
];

describe("SelectField", () => {
  it("o rótulo nomeia o seletor e mostra a opção atual", () => {
    render(
      <SelectField
        label="Unidade"
        value="rolo"
        options={options}
        onValueChange={vi.fn()}
      />,
    );

    const select = screen.getByRole("combobox", { name: "Unidade" });
    expect(select).toHaveValue("rolo");
    expect(screen.getAllByRole("option")).toHaveLength(3);
  });

  it("escolher outra opção avisa com o valor", async () => {
    const onValueChange = vi.fn();
    render(
      <SelectField
        label="Unidade"
        value="unidade"
        options={options}
        onValueChange={onValueChange}
      />,
    );

    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Unidade" }),
      "outro",
    );

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("outro");
  });

  it("respeita o id recebido para ligar o rótulo", () => {
    render(
      <SelectField
        id="unidade-do-item"
        label="Unidade"
        value="unidade"
        options={options}
        onValueChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("combobox", { name: "Unidade" })).toHaveAttribute(
      "id",
      "unidade-do-item",
    );
  });

  it("mostra a descrição ligada ao seletor", () => {
    render(
      <SelectField
        label="Setor"
        value="unidade"
        options={options}
        description="Só para operador."
        onValueChange={vi.fn()}
      />,
    );

    const description = screen.getByText("Só para operador.");
    expect(screen.getByRole("combobox", { name: "Setor" })).toHaveAttribute(
      "aria-describedby",
      description.id,
    );
  });

  it("com erro marca o seletor inválido e anuncia a mensagem", () => {
    render(
      <SelectField
        label="Setor"
        value="unidade"
        options={options}
        error="Escolha o setor do operador."
        onValueChange={vi.fn()}
      />,
    );

    const select = screen.getByRole("combobox", { name: "Setor" });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Escolha o setor do operador.");
    expect(select).toHaveAttribute("aria-invalid", "true");
    expect(select).toHaveAttribute(
      "aria-describedby",
      expect.stringContaining(alert.id),
    );
  });

  it("sem erro não marca inválido", () => {
    render(
      <SelectField
        label="Setor"
        value="unidade"
        options={options}
        onValueChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("combobox", { name: "Setor" })).not.toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("desabilitado não aceita escolha", async () => {
    const onValueChange = vi.fn();
    render(
      <SelectField
        label="Setor"
        value="unidade"
        options={options}
        disabled
        onValueChange={onValueChange}
      />,
    );

    const select = screen.getByRole("combobox", { name: "Setor" });
    expect(select).toBeDisabled();
    await userEvent.selectOptions(select, "rolo");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  describe('layout="dialog" (o campo do modal dos cadastros)', () => {
    it("o rótulo nomeia o seletor, a escolha avisa com o valor e a lista é a mesma", async () => {
      const onValueChange = vi.fn();
      render(
        <SelectField
          layout="dialog"
          label="Unidade"
          value="unidade"
          options={options}
          onValueChange={onValueChange}
        />,
      );

      const select = screen.getByRole("combobox", { name: "Unidade" });
      expect(select).toHaveValue("unidade");
      expect(screen.getAllByRole("option")).toHaveLength(3);

      await userEvent.selectOptions(select, "outro");

      expect(onValueChange).toHaveBeenCalledExactlyOnceWith("outro");
    });

    it("com erro marca o seletor inválido e anuncia a mensagem", () => {
      render(
        <SelectField
          layout="dialog"
          label="Unidade"
          value="unidade"
          options={options}
          error="Escolha uma unidade."
          onValueChange={vi.fn()}
        />,
      );

      const select = screen.getByRole("combobox", { name: "Unidade" });
      const alert = screen.getByRole("alert");
      expect(alert).toHaveTextContent("Escolha uma unidade.");
      expect(select).toHaveAttribute("aria-invalid", "true");
      expect(select).toHaveAttribute(
        "aria-describedby",
        expect.stringContaining(alert.id),
      );
    });

    it("desabilitado não aceita escolha", async () => {
      const onValueChange = vi.fn();
      render(
        <SelectField
          layout="dialog"
          label="Unidade"
          value="unidade"
          options={options}
          disabled
          onValueChange={onValueChange}
        />,
      );

      const select = screen.getByRole("combobox", { name: "Unidade" });
      expect(select).toBeDisabled();
      await userEvent.selectOptions(select, "rolo");
      expect(onValueChange).not.toHaveBeenCalled();
    });
  });
});

describe('SelectField picker="popup" (o Select do app no lugar do <select> nativo)', () => {
  function renderPopup(props: Partial<Parameters<typeof SelectField>[0]> = {}) {
    return render(
      <MotionTree>
        <SelectField
          layout="dialog"
          picker="popup"
          label="Unidade"
          value="unidade"
          options={options}
          onValueChange={vi.fn()}
          {...props}
        />
      </MotionTree>,
    );
  }

  it("o rótulo nomeia o campo, que mostra a opção atual e só lista as opções depois de aberto", async () => {
    renderPopup({ value: "rolo" });

    const field = screen.getByRole("combobox", { name: "Unidade" });
    expect(field).toHaveTextContent("Rolo");
    expect(screen.queryByRole("option")).not.toBeInTheDocument();

    await userEvent.click(field);

    const listed = await screen.findAllByRole("option");
    expect(listed).toHaveLength(3);
    expect(screen.getByRole("option", { name: "Rolo", selected: true })).toBe(
      listed[1],
    );
  });

  it("escolher uma opção avisa uma vez com o valor e fecha a lista", async () => {
    const onValueChange = vi.fn();
    renderPopup({ onValueChange });

    await pickOption(screen.getByRole("combobox", { name: "Unidade" }), "Rolo");

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("rolo");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  });

  it("a opção 'Outro…' é escolhida como qualquer outra", async () => {
    const onValueChange = vi.fn();
    renderPopup({ onValueChange });

    await pickOption(
      screen.getByRole("combobox", { name: "Unidade" }),
      "Outro…",
    );

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("outro");
  });

  it("respeita o id recebido para ligar o rótulo, e clicar no rótulo abre a lista", async () => {
    renderPopup({ id: "unidade-do-item" });

    const field = screen.getByRole("combobox", { name: "Unidade" });
    expect(field).toHaveAttribute("id", "unidade-do-item");
    await userEvent.click(screen.getByText("Unidade", { selector: "label" }));

    expect(await screen.findByRole("listbox")).toBeInTheDocument();
  });

  it("mostra a descrição ligada ao campo", () => {
    renderPopup({ description: "Só para operador." });

    expect(
      screen.getByRole("combobox", { name: "Unidade" }),
    ).toHaveAccessibleDescription("Só para operador.");
  });

  it("com erro marca o campo inválido e anuncia a mensagem", () => {
    renderPopup({ error: "Escolha uma unidade." });

    const field = screen.getByRole("combobox", { name: "Unidade" });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Escolha uma unidade.");
    expect(field).toBeInvalid();
    expect(field).toHaveAccessibleDescription("Escolha uma unidade.");
  });

  it("sem erro não marca inválido", () => {
    renderPopup();

    expect(screen.getByRole("combobox", { name: "Unidade" })).toBeValid();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("desabilitado não abre nem aceita escolha", async () => {
    const onValueChange = vi.fn();
    renderPopup({ disabled: true, onValueChange });

    const field = screen.getByRole("combobox", { name: "Unidade" });
    expect(field).toBeDisabled();
    await userEvent.click(field);

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("teclado: seta abre a lista, seta move, Enter escolhe; Esc fecha sem escolher", async () => {
    const onValueChange = vi.fn();
    renderPopup({ onValueChange });

    await userEvent.tab();
    expect(screen.getByRole("combobox", { name: "Unidade" })).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    await screen.findByRole("listbox");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(onValueChange).not.toHaveBeenCalled();

    await userEvent.keyboard("{ArrowDown}");
    await screen.findByRole("listbox");
    await userEvent.keyboard("{ArrowDown}{Enter}");

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("rolo");
  });

  it("sem picker o campo continua o <select> nativo (as opções já estão na tela)", () => {
    render(
      <SelectField
        layout="dialog"
        label="Unidade"
        value="unidade"
        options={options}
        onValueChange={vi.fn()}
      />,
    );

    expect(screen.getAllByRole("option")).toHaveLength(3);
  });
});
