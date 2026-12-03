import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RequestItems } from "./RequestItems";

function lines(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    itemId: `item-${index}`,
    name: `Item ${String(index + 1).padStart(2, "0")}`,
    unit: "rolo",
    quantity: index + 1,
  }));
}

describe("RequestItems — página", () => {
  it("é a região 'Itens' com o h2 de 24 e a contagem à direita", () => {
    render(<RequestItems items={lines(3)} layout="page" />);

    const region = screen.getByRole("region", { name: "Itens" });
    const title = within(region).getByRole("heading", {
      level: 2,
      name: "Itens",
    });
    expect(title).toHaveClass("text-[24px]", "font-black");
    const count = within(region).getByText("3 itens");
    expect(count).toHaveClass(
      "font-mono",
      "text-[13px]",
      "font-medium",
      "text-muted-foreground",
    );
    expect(title.parentElement).toContainElement(count);
  });

  it.each([
    [1, "1 item"],
    [2, "2 itens"],
    [50, "50 itens"],
  ] as const)("%i itens: a contagem diz '%s'", (total, label) => {
    render(<RequestItems items={lines(total)} layout="page" />);

    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.queryAllByRole("listitem")).toHaveLength(total);
  });

  it("sem itens: 'Nenhum item.', nenhuma lista e nenhuma contagem", () => {
    render(<RequestItems items={[]} layout="page" />);

    expect(screen.queryByText("0 itens")).toBeNull();

    expect(screen.getByText("Nenhum item.")).toHaveClass(
      "text-[15px]",
      "text-muted-foreground",
    );
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("a lista é um bloco accent de raio 22; a 1ª linha sem separador, as outras com", () => {
    render(<RequestItems items={lines(3)} layout="page" />);

    expect(screen.getByRole("list")).toHaveClass(
      "rounded-[22px]",
      "bg-accent",
      "py-1",
    );
    const rows = screen.getAllByRole("listitem");
    expect(rows[0]).toHaveClass("first:border-t-0");
    for (const row of rows) {
      expect(row).toHaveClass("mx-[18px]", "py-3.5", "border-t", "gap-4");
    }
  });

  it("quantidade Satoshi 900 20 com milhar pt-BR e unidade mono 12; o texto '12 rolo' é um nó acessível só", () => {
    render(
      <RequestItems
        items={[
          { itemId: "a", name: "Rolo", unit: "rolo", quantity: 12 },
          { itemId: "b", name: "Caixa", unit: "caixas", quantity: 99_999 },
        ]}
        layout="page"
      />,
    );

    const [first, second] = screen.getAllByRole("listitem");
    expect(first).toHaveTextContent("12 rolo");
    expect(second).toHaveTextContent("99.999 caixas");
    const quantity = within(first as HTMLElement).getByText("12");
    expect(quantity).toHaveClass(
      "font-heading",
      "text-[20px]",
      "font-black",
      "tabular-nums",
    );
    const unit = within(first as HTMLElement).getByText("rolo");
    expect(unit).toHaveClass(
      "font-mono",
      "text-[12px]",
      "text-muted-foreground",
    );
    expect(quantity.parentElement).toBe(unit.parentElement);
    expect(quantity.parentElement?.textContent).toBe("12 rolo");
  });

  it("nome longo sem espaço quebra e não empurra a quantidade", () => {
    render(
      <RequestItems
        items={[
          {
            itemId: "a",
            name: "Paletizadora".repeat(12),
            unit: "un",
            quantity: 1,
          },
        ]}
        layout="page"
      />,
    );

    const name = screen.getByText("Paletizadora".repeat(12));
    expect(name).toHaveClass("min-w-0", "break-words", "text-[15.5px]");
  });
});

describe("RequestItems — preview (sheet)", () => {
  it("o título é um h3 de 19 em Satoshi 700, sem a contagem", () => {
    render(<RequestItems items={lines(2)} layout="sheet" />);

    const title = screen.getByRole("heading", { level: 3, name: "Itens" });
    expect(title).toHaveClass(
      "font-heading",
      "text-[19px]",
      "font-bold",
      "tracking-[-0.01em]",
    );
    expect(screen.queryByText("2 itens")).toBeNull();
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
  });

  it("linhas com margem 16 e padding 12; '{qtd} {unidade}' num nó só", () => {
    render(
      <RequestItems
        items={[{ itemId: "a", name: "Rolo", unit: "rolo", quantity: 12 }]}
        layout="sheet"
      />,
    );

    const row = screen.getByRole("listitem");
    expect(row).toHaveClass("mx-4", "py-3", "text-[14.5px]");
    const value = screen.getByText("12 rolo");
    expect(value).toHaveClass("font-heading", "font-bold", "tabular-nums");
    expect(screen.getByRole("list")).toHaveClass("rounded-[22px]", "bg-accent");
  });

  it("sem itens: 'Nenhum item.' em 14,5", () => {
    render(<RequestItems items={[]} layout="sheet" />);

    expect(screen.getByText("Nenhum item.")).toHaveClass(
      "text-[14.5px]",
      "text-muted-foreground",
    );
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("50 itens: 50 linhas", () => {
    render(<RequestItems items={lines(50)} layout="sheet" />);

    expect(screen.getAllByRole("listitem")).toHaveLength(50);
  });
});
