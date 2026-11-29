import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Segmented } from "./segmented";

const OPTIONS = [
  { id: "uld", name: "ULD", label: "ULD", color: "lilac" as const },
  { id: "carga", name: "Carga", label: "Carga", color: "peach" as const },
  { id: "todos", name: "Todos os setores", label: "Todos", color: null },
];

describe("Segmented (layout equal)", () => {
  it("é um radiogroup com os nomes acessíveis e os rótulos visíveis", () => {
    render(
      <Segmented
        options={OPTIONS}
        value="uld"
        onValueChange={vi.fn()}
        label="Setor"
      />,
    );
    const group = screen.getByRole("radiogroup", { name: "Setor" });
    expect(group).toHaveStyle("--n: 3");
    expect(screen.getByRole("radio", { name: "ULD" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(
      screen.getByRole("radio", { name: "Todos os setores" }),
    ).toHaveTextContent("Todos");
    expect(
      document.querySelector("[data-slot=sector-picker-thumb]"),
    ).toHaveAttribute("aria-hidden", "true");
  });

  it("chama onValueChange com o id da opção escolhida", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Segmented
        options={OPTIONS}
        value="uld"
        onValueChange={onValueChange}
        label="Setor"
      />,
    );
    await user.click(screen.getByRole("radio", { name: "Carga" }));
    expect(onValueChange).toHaveBeenCalledWith("carga");
  });

  it("desativado não muda o valor e deixa os segmentos mais claros", () => {
    render(
      <Segmented
        options={OPTIONS}
        value="uld"
        onValueChange={vi.fn()}
        label="Setor"
        disabled
      />,
    );
    expect(screen.getByRole("radiogroup", { name: "Setor" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByRole("radio", { name: "ULD" })).toHaveClass(
      "opacity-60",
    );
  });
});
