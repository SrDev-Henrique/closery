import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CheckList } from "./CheckList";

const OPTIONS = [
  { value: "all", label: "Todos os itens" },
  { value: "a", label: "Cinta azul (unidade)" },
  { value: "b", label: "Lona (rolo) (inativo)" },
];

describe("CheckList", () => {
  it("é um grupo de rádio nomeado pela prop label", () => {
    render(
      <CheckList
        label="Item"
        value="all"
        options={OPTIONS}
        onChange={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("radiogroup", { name: "Item" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
  });

  it("a linha marcada fica em semibold e mostra o Check; as outras ficam normais com o Check invisível", () => {
    render(
      <CheckList label="Item" value="a" options={OPTIONS} onChange={vi.fn()} />,
    );
    const selected = screen.getByRole("radio", {
      name: "Cinta azul (unidade)",
    });
    const other = screen.getByRole("radio", { name: "Todos os itens" });
    expect(selected).toBeChecked();
    expect(selected).toHaveClass("font-semibold");
    expect(selected.querySelector("svg")).toHaveClass("opacity-100");
    expect(other).toHaveClass("font-normal");
    expect(other.querySelector("svg")).toHaveClass("opacity-0");
    expect(other.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("cada linha tem no mínimo 46px (min-h-[46px])", () => {
    render(
      <CheckList
        label="Item"
        value="all"
        options={OPTIONS}
        onChange={vi.fn()}
      />,
    );
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveClass("min-h-[46px]");
    }
  });

  it("escolher uma linha chama onChange com o valor", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <CheckList
        label="Item"
        value="all"
        options={OPTIONS}
        onChange={onChange}
      />,
    );
    await user.click(
      screen.getByRole("radio", { name: "Lona (rolo) (inativo)" }),
    );
    expect(onChange).toHaveBeenCalledWith("b");
  });

  it("sem opções, o grupo fica vazio", () => {
    render(
      <CheckList label="Item" value="all" options={[]} onChange={vi.fn()} />,
    );
    expect(
      screen.getByRole("radiogroup", { name: "Item" }),
    ).toBeEmptyDOMElement();
  });
});
