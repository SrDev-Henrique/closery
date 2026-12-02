import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import type { FieldValues, ItemLine } from "@/features/handovers/types";
import { HandoverFields } from "./HandoverFields";
import { useNoteDrafts } from "./useNoteDrafts";

const REDE: ItemLine = {
  itemId: "i-rede",
  name: "Rede de proteção",
  unit: "unidade",
  kind: "control",
  quantity: 18,
  note: "",
};
const STRETCH: ItemLine = {
  itemId: "i-stretch",
  name: "Stretch",
  unit: "rolo",
  kind: "stock",
  quantity: 15,
  note: "",
};

const ORIGINAL: FieldValues = {
  occurrencesText: "",
  nextShiftText: "",
  quantities: { "i-rede": 18, "i-stretch": 15 },
  notes: { "i-rede": "", "i-stretch": "" },
};

function Harness({
  values,
  originals,
}: {
  values: FieldValues;
  originals?: FieldValues | null;
}) {
  const noteDrafts = useNoteDrafts();
  return (
    <TooltipProvider>
      <HandoverFields
        controls={[REDE]}
        stock={[STRETCH]}
        values={values}
        onChange={vi.fn()}
        onCommit={vi.fn()}
        canManageCatalog={false}
        itemsHref="/admin/itens?setor=s1"
        noteDrafts={noteDrafts}
        onNoteConfirm={vi.fn()}
        onNoteDelete={vi.fn()}
        originals={originals}
      />
    </TooltipProvider>
  );
}

describe("HandoverFields com `originals` (Corrigir com motivo)", () => {
  it("sem `originals` (Preenchendo e Corrigir direto) nenhum selo aparece", () => {
    render(
      <Harness
        values={{ ...ORIGINAL, quantities: { "i-rede": 25, "i-stretch": 1 } }}
      />,
    );

    expect(screen.queryByText(/^Era /)).not.toBeInTheDocument();
  });

  it("`originals: null` é o mesmo que ausente", () => {
    render(
      <Harness
        values={{ ...ORIGINAL, quantities: { "i-rede": 25, "i-stretch": 1 } }}
        originals={null}
      />,
    );

    expect(screen.queryByText(/^Era /)).not.toBeInTheDocument();
  });

  it("o selo aparece só no item alterado, com o valor de antes", () => {
    render(
      <Harness
        values={{ ...ORIGINAL, quantities: { "i-rede": 20, "i-stretch": 15 } }}
        originals={ORIGINAL}
      />,
    );

    expect(screen.getByText("Era 18")).toBeInTheDocument();
    expect(screen.getAllByText(/^Era /)).toHaveLength(1);
  });

  it("os dois itens alterados, um em cada seção: um selo em cada", () => {
    render(
      <Harness
        values={{ ...ORIGINAL, quantities: { "i-rede": 0, "i-stretch": 16 } }}
        originals={ORIGINAL}
      />,
    );

    expect(screen.getByText("Era 18")).toBeInTheDocument();
    expect(screen.getByText("Era 15")).toBeInTheDocument();
  });

  it("só a observação mudou: 'Era outra obs.'", () => {
    render(
      <Harness
        values={{
          ...ORIGINAL,
          notes: { "i-rede": "Rasgada", "i-stretch": "" },
        }}
        originals={ORIGINAL}
      />,
    );

    expect(screen.getByText("Era outra obs.")).toBeInTheDocument();
  });

  it("igual ao original (ou só espaços na observação): nenhum selo", () => {
    render(
      <Harness
        values={{ ...ORIGINAL, notes: { "i-rede": "   ", "i-stretch": "" } }}
        originals={ORIGINAL}
      />,
    );

    expect(screen.queryByText(/^Era /)).not.toBeInTheDocument();
  });
});
