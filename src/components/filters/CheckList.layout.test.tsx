import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CheckList } from "./CheckList";

const OPTIONS = [
  { value: "all", label: "Todos os itens" },
  { value: "a", label: "Cinta azul (unidade)" },
  { value: "b", label: "Cinta vermelha (unidade) (inativo)" },
];

describe("CheckList (linhas da folha)", () => {
  it("a lista é um grupo nomeado, sem espaço entre as linhas, com raio 22 e padding 4", () => {
    render(
      <CheckList
        label="Item"
        value="all"
        options={OPTIONS}
        onChange={vi.fn()}
      />,
    );
    const group = screen.getByRole("radiogroup", { name: "Item" });
    expect(group).toHaveClass("rounded-[22px]", "bg-accent", "p-1");
    expect(group.className).not.toMatch(/(^|\s)gap-/);
  });

  it("cada linha tem 46px, raio 18, padding 8/14/8/12, gap 10 e 14,5px com entrelinha 1,35", () => {
    render(
      <CheckList
        label="Item"
        value="all"
        options={OPTIONS}
        onChange={vi.fn()}
      />,
    );
    const rows = screen.getAllByRole("radio");
    expect(rows).toHaveLength(3);
    for (const row of rows) {
      expect(row).toHaveClass(
        "min-h-[46px]",
        "rounded-[18px]",
        "gap-2.5",
        "py-2",
        "pr-3.5",
        "pl-3",
        "text-[14.5px]",
        "leading-[1.35]",
      );
      expect(row).not.toHaveClass("text-sm");
      expect(row).not.toHaveClass("px-2.5");
    }
  });

  it("só a marcada fica em 600 e mostra o Check; as outras reservam o espaço com opacity-0", () => {
    render(
      <CheckList label="Item" value="a" options={OPTIONS} onChange={vi.fn()} />,
    );
    const rows = screen.getAllByRole("radio");
    const checks = rows.map((row) => row.querySelector("svg"));
    expect(checks.every((check) => check !== null)).toBe(true);
    expect(rows[1]).toHaveClass("font-semibold");
    expect(checks[1]).toHaveClass("opacity-100");
    for (const index of [0, 2]) {
      expect(rows[index]).toHaveClass("font-normal");
      expect(rows[index]).not.toHaveClass("font-semibold");
      expect(checks[index]).toHaveClass("opacity-0");
      expect(checks[index]).toHaveClass("size-4", "flex-none");
      expect(checks[index]).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("nome longo quebra dentro da linha (não estoura nem corta)", () => {
    const long = "Fita adesiva ".repeat(12).trim();
    render(
      <CheckList
        label="Item"
        value="all"
        options={[{ value: "x", label: long }]}
        onChange={vi.fn()}
      />,
    );
    const label = screen.getByText(long);
    expect(label).toHaveClass("min-w-0", "break-words");
    expect(label).not.toHaveClass("truncate");
  });

  it("escolher uma linha chama onChange com o valor; o teclado também escolhe", async () => {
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
    await user.click(screen.getByRole("radio", { name: /Cinta azul/ }));
    expect(onChange).toHaveBeenLastCalledWith("a");

    screen.getByRole("radio", { name: "Todos os itens" }).focus();
    await user.keyboard("{ArrowDown}");
    expect(onChange).toHaveBeenLastCalledWith("a");
  });

  it("sem opções não desenha linha nenhuma, só o grupo vazio", () => {
    render(
      <CheckList label="Item" value="all" options={[]} onChange={vi.fn()} />,
    );
    expect(
      screen.getByRole("radiogroup", { name: "Item" }),
    ).toBeInTheDocument();
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
  });

  it('size="lg" (Solicitações): 15px, a marcada em 700 e as outras em 500', () => {
    render(
      <CheckList
        label="Item"
        value="a"
        options={OPTIONS}
        onChange={vi.fn()}
        size="lg"
      />,
    );
    const rows = screen.getAllByRole("radio");
    expect(rows[1]).toHaveClass("text-[15px]", "font-bold");
    expect(rows[0]).toHaveClass("text-[15px]", "font-medium");
    expect(rows[0]).not.toHaveClass("text-[14.5px]");
  });
});
