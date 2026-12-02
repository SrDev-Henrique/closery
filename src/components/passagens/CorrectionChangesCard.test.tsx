import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { HandoverChangeRow } from "@/features/handovers/handoverChanges";
import { CorrectionChangesCard } from "./CorrectionChangesCard";

const ROWS: HandoverChangeRow[] = [
  { key: "quantity:a", label: "Rede de proteção", detail: "18 → 20" },
  { key: "note:a", label: "Rede de proteção", detail: "observação" },
  { key: "occurrences", label: "Ocorrências do turno", detail: "texto" },
];

describe("CorrectionChangesCard", () => {
  it("sem linhas: o título e a ajuda, sem lista", () => {
    render(<CorrectionChangesCard rows={[]} />);

    expect(
      screen.getByRole("heading", { name: "Nenhuma alteração ainda" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Altere os valores ao lado. O servidor registra só o que mudou.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("uma linha: 'campo alterado' no singular", () => {
    render(<CorrectionChangesCard rows={ROWS.slice(0, 1)} />);

    expect(
      screen.getByRole("heading", { name: "1 campo alterado" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/O servidor registra só o que mudou/),
    ).not.toBeInTheDocument();
  });

  it("várias linhas: o título conta, e cada linha tem o campo e o detalhe", () => {
    render(<CorrectionChangesCard rows={ROWS} />);

    expect(
      screen.getByRole("heading", { name: "3 campos alterados" }),
    ).toBeInTheDocument();
    const items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent("Rede de proteção");
    expect(items[0]).toHaveTextContent("18 → 20");
    expect(items[1]).toHaveTextContent("observação");
    expect(items[2]).toHaveTextContent("Ocorrências do turno");
    expect(items[2]).toHaveTextContent("texto");
  });

  it("o campo é cortado com reticências (não empurra o detalhe) e o detalhe é mono e alinhado", () => {
    render(
      <CorrectionChangesCard
        rows={[
          {
            key: "quantity:a",
            label:
              "Rede de proteção de carga especial internacional com nome muito longo",
            detail: "99.999 → 0",
          },
        ]}
      />,
    );

    expect(screen.getByText(/Rede de proteção de carga especial/)).toHaveClass(
      "min-w-0",
      "truncate",
    );
    expect(screen.getByText("99.999 → 0")).toHaveClass(
      "flex-none",
      "font-mono",
      "tabular-nums",
    );
  });

  it("é um cartão de raio 28 rotulado pelo título", () => {
    render(<CorrectionChangesCard rows={ROWS} />);

    const card = screen.getByRole("region", { name: "3 campos alterados" });
    expect(card).toHaveClass("rounded-[28px]", "bg-card", "p-6");
  });
});
