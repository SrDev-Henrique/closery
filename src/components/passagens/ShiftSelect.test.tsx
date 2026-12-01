import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DarkField, ShiftSelect } from "./ShiftSelect";

const OPTIONS = [
  { value: "t1", name: "Turno 1", hours: "08:00–16:00" },
  { value: "t2", name: "Turno 2", hours: "16:00–00:00" },
];

describe("ShiftSelect — campo escuro do handoff de passagem", () => {
  it("mostra o eyebrow, o nome e o horário do turno atual", () => {
    render(
      <ShiftSelect value="t1" options={OPTIONS} onValueChange={vi.fn()} />,
    );
    expect(screen.getByText("Turno")).toHaveClass(
      "font-mono",
      "text-[11px]",
      "uppercase",
    );
    expect(screen.getByText("Turno 1")).toHaveClass(
      "font-heading",
      "text-[20px]",
      "font-black",
    );
    expect(screen.getByText("08:00–16:00")).toHaveClass(
      "font-mono",
      "text-[14px]",
    );
  });

  it("o gatilho é um campo escuro de 64px com raio 24 e sem borda", () => {
    render(
      <ShiftSelect value="t1" options={OPTIONS} onValueChange={vi.fn()} />,
    );
    const trigger = screen.getByRole("combobox");
    expect(trigger).toHaveClass(
      "min-h-16",
      "rounded-[24px]",
      "border-0",
      "bg-on-pastel",
      "text-on-pastel-ink",
    );
  });

  it("escolher outra opção chama onValueChange com o valor", async () => {
    const change = vi.fn();
    const user = userEvent.setup();
    render(<ShiftSelect value="t1" options={OPTIONS} onValueChange={change} />);
    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: /Turno 2/ }));
    expect(change).toHaveBeenCalledWith("t2");
  });
});

describe("estado desabilitado", () => {
  it("o gatilho do turno desabilitado fica esmaecido e sem cursor de clique", () => {
    render(
      <ShiftSelect
        value="t1"
        options={OPTIONS}
        onValueChange={vi.fn()}
        disabled
      />,
    );
    const trigger = screen.getByRole("combobox");
    expect(trigger).toHaveAttribute("data-disabled");
    expect(trigger).toHaveClass(
      "data-disabled:opacity-60",
      "data-disabled:cursor-not-allowed",
    );
  });

  it("o campo de data desabilitado esmaece o rótulo inteiro", () => {
    render(
      <DarkField
        id="data"
        label="Data"
        value="2026-11-28"
        onChange={vi.fn()}
        disabled
      />,
    );
    const label = screen.getByText("Data").closest("label");
    expect(screen.getByLabelText("Data")).toBeDisabled();
    expect(label).toHaveClass(
      "has-disabled:opacity-60",
      "has-disabled:cursor-not-allowed",
    );
  });
});

describe("DarkField", () => {
  it("rótulo mono e input de data no mesmo campo escuro", () => {
    render(
      <DarkField
        id="data"
        label="Data"
        value="2026-11-28"
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByText("Data")).toHaveClass("font-mono", "text-[11px]");
    const input = screen.getByLabelText("Data");
    expect(input).toHaveAttribute("type", "date");
    expect(input).toHaveAttribute("value", "2026-11-28");
    expect(input).toHaveClass("bg-transparent", "text-[20px]", "font-black");
  });

  it("o campo mostra o foco no rótulo e declara o esquema escuro do calendário", () => {
    render(
      <DarkField
        id="data"
        label="Data"
        value="2026-11-28"
        onChange={vi.fn()}
      />,
    );
    const label = screen.getByText("Data").closest("label");
    expect(label).toHaveClass(
      "focus-within:outline-2",
      "focus-within:outline-solid",
      "focus-within:outline-offset-2",
      "focus-within:outline-on-pastel",
      "scheme-dark",
    );
  });

  it("o gatilho do turno tem recuo no foco", () => {
    render(
      <ShiftSelect value="t1" options={OPTIONS} onValueChange={vi.fn()} />,
    );
    expect(screen.getByRole("combobox")).toHaveClass(
      "focus-visible:outline-offset-2",
    );
  });
});
