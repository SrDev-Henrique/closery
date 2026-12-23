import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ChipGroup } from "./ChipGroup";

const OPTIONS = [
  { value: "all", label: "Todas" },
  { value: "missing", label: "Sem passagem" },
  { value: "unconfirmed", label: "Não confirmada" },
];

describe("ChipGroup", () => {
  it("é um grupo de rádio nomeado, com um chip por opção", () => {
    render(
      <ChipGroup
        label="Situação"
        value="all"
        options={OPTIONS}
        onChange={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("radiogroup", { name: "Situação" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
  });

  it("marca só a opção do value e pinta o chip marcado com os tokens primary", () => {
    render(
      <ChipGroup
        label="Situação"
        value="missing"
        options={OPTIONS}
        onChange={vi.fn()}
      />,
    );
    const selected = screen.getByRole("radio", { name: "Sem passagem" });
    const other = screen.getByRole("radio", { name: "Todas" });
    expect(selected).toBeChecked();
    expect(other).not.toBeChecked();
    expect(selected).toHaveClass("bg-primary", "text-primary-foreground");
    expect(other).toHaveClass("bg-accent", "text-foreground");
  });

  it("cada chip tem 44px de altura e o mesmo rótulo do protótipo (h-11, min-w-11)", () => {
    render(
      <ChipGroup
        label="Situação"
        value="all"
        options={OPTIONS}
        onChange={vi.fn()}
      />,
    );
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveClass("h-11", "min-w-11", "rounded-full");
    }
  });

  it("escolher um chip chama onChange com o valor (string)", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <ChipGroup
        label="Situação"
        value="all"
        options={OPTIONS}
        onChange={onChange}
      />,
    );
    await user.click(screen.getByRole("radio", { name: "Não confirmada" }));
    expect(onChange).toHaveBeenCalledWith("unconfirmed");
  });

  it("sem opções, o grupo existe e fica vazio; com nome longo o chip continua inteiro", () => {
    const { rerender } = render(
      <ChipGroup label="Turno" value="all" options={[]} onChange={vi.fn()} />,
    );
    expect(
      screen.getByRole("radiogroup", { name: "Turno" }),
    ).toBeEmptyDOMElement();
    expect(screen.queryAllByRole("radio")).toHaveLength(0);

    rerender(
      <ChipGroup
        label="Turno"
        value="long"
        options={[
          {
            value: "long",
            label: "Turno da madrugada de fechamento do mês (inativo)",
          },
        ]}
        onChange={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("radio", {
        name: "Turno da madrugada de fechamento do mês (inativo)",
      }),
    ).toBeChecked();
  });
});

describe("ChipGroup: cor e disabled", () => {
  const SECTORS = [
    { value: "a", label: "Setor A", color: "sky" as const },
    { value: "b", label: "Setor B" },
  ];

  it("a opção com cor ganha a bolinha do setor, fora do nome acessível", () => {
    render(
      <ChipGroup
        label="Setor"
        value="a"
        options={SECTORS}
        onChange={vi.fn()}
      />,
    );

    const dot = screen
      .getByRole("radio", { name: "Setor A" })
      .querySelector("[aria-hidden]");
    expect(dot).toHaveClass("bg-sector-sky");
    expect(
      screen
        .getByRole("radio", { name: "Setor B" })
        .querySelector('[data-slot="chip-dot"]'),
    ).toBeNull();
  });

  it("sem erro o grupo não se diz inválido; com erro, diz e aponta a mensagem", () => {
    const props = {
      label: "Setor",
      value: "a",
      options: SECTORS,
      onChange: vi.fn(),
    };
    const { rerender } = render(<ChipGroup {...props} />);
    const group = screen.getByRole("radiogroup", { name: "Setor" });
    expect(group).not.toHaveAttribute("aria-invalid");
    expect(group).not.toHaveAttribute("aria-describedby");

    rerender(
      <>
        <ChipGroup {...props} invalid describedBy="erro-setor" />
        <p id="erro-setor">Este setor está inativo.</p>
      </>,
    );

    const invalidGroup = screen.getByRole("radiogroup", { name: "Setor" });
    expect(invalidGroup).toBeInvalid();
    expect(invalidGroup).toHaveAccessibleDescription(
      "Este setor está inativo.",
    );
  });

  it("disabled não deixa trocar a escolha", async () => {
    const onChange = vi.fn();
    render(
      <ChipGroup
        label="Setor"
        value="a"
        options={SECTORS}
        onChange={onChange}
        disabled
      />,
    );

    await userEvent.click(screen.getByRole("radio", { name: "Setor B" }));

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole("radio", { name: "Setor A" })).toBeChecked();
  });
});
