import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { ProgressRow } from "@/features/handovers/handoverProgress";
import { HandoverChecklist } from "./HandoverChecklist";

const ROWS: ProgressRow[] = [
  { key: "controls", label: "Controles", value: "1 de 2", done: true },
  { key: "stock", label: "Estoque", value: "0 de 1", done: false },
  { key: "occurrences", label: "Ocorrências", value: "Vazio", done: false },
  {
    key: "nextShift",
    label: "Próximo turno",
    value: "Preenchido",
    done: true,
  },
];

describe("HandoverChecklist", () => {
  it("é uma região nomeada pelo título, com uma linha por entrada: rótulo e valor", () => {
    render(<HandoverChecklist rows={ROWS} />);

    const card = screen.getByRole("region", { name: "Antes de entregar" });
    expect(
      within(card).getByRole("heading", {
        level: 2,
        name: "Antes de entregar",
      }),
    ).toBeInTheDocument();
    const items = within(card).getAllByRole("listitem");
    expect(items).toHaveLength(4);
    expect(items[0]).toHaveTextContent("Controles");
    expect(items[0]).toHaveTextContent("1 de 2");
    expect(items[2]).toHaveTextContent("Ocorrências");
    expect(items[2]).toHaveTextContent("Vazio");
    expect(items[3]).toHaveTextContent("Preenchido");
  });

  it("só as linhas feitas levam o check; as outras levam o tracejado redondo", () => {
    render(<HandoverChecklist rows={ROWS} />);

    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => item.getAttribute("data-done"))).toEqual([
      "true",
      "false",
      "false",
      "true",
    ]);
    expect(items[0]?.querySelector("svg")).not.toBeNull();
    expect(items[3]?.querySelector("svg")).not.toBeNull();
    expect(items[1]?.querySelector("svg")).toBeNull();
    expect(items[2]?.querySelector("svg")).toBeNull();
  });

  it("o indicador é decorativo (aria-hidden): o estado já está no texto do valor", () => {
    render(<HandoverChecklist rows={ROWS} />);

    for (const item of screen.getAllByRole("listitem")) {
      const indicator = item.firstElementChild;
      expect(indicator).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("a ordem das linhas é a recebida e o valor máximo cabe sem quebrar", () => {
    render(
      <HandoverChecklist
        rows={[
          {
            key: "controls",
            label: "Controles",
            value: "99.999 de 99.999",
            done: true,
          },
          { key: "stock", label: "Estoque", value: "0 de 0", done: false },
        ]}
      />,
    );

    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("99.999 de 99.999");
    expect(screen.getByText("99.999 de 99.999")).toHaveClass(
      "whitespace-nowrap",
    );
    expect(items[1]).toHaveTextContent("0 de 0");
  });

  it("sem linhas, o cartão e o título continuam e não há lista cheia", () => {
    render(<HandoverChecklist rows={[]} />);

    expect(
      screen.getByRole("heading", { name: "Antes de entregar" }),
    ).toBeInTheDocument();
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });
});
