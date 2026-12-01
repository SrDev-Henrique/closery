import type { FieldValues, ItemLine } from "./types";

// Quanto da passagem já tem valor: o rail "Antes de entregar" e o "N de M com
// valor" dos cabeçalhos de seção leem daqui. Puro: nada de DOM nem de I/O.

export type ProgressKey = "controls" | "stock" | "occurrences" | "nextShift";

export type ProgressRow = {
  key: ProgressKey;
  label: string;
  value: string;
  done: boolean;
};

// Um item "tem valor" quando a quantidade é maior que zero ou a observação tem
// texto depois do trim (PD-E7: só espaços não conta).
export function hasValue(quantity: number, note: string): boolean {
  return quantity > 0 || note.trim() !== "";
}

export function filledCount(
  lines: readonly { itemId: string }[],
  values: FieldValues,
): number {
  return lines.filter((line) =>
    hasValue(
      values.quantities[line.itemId] ?? 0,
      values.notes[line.itemId] ?? "",
    ),
  ).length;
}

export function sectionCountLabel(filled: number, total: number): string {
  return `${filled} de ${total} com valor`;
}

function hasText(text: string): boolean {
  return text.trim() !== "";
}

export function handoverProgress(
  lines: {
    controls: readonly ItemLine[];
    stock: readonly ItemLine[];
  },
  values: FieldValues,
): ProgressRow[] {
  const controls = filledCount(lines.controls, values);
  const stock = filledCount(lines.stock, values);
  return [
    {
      key: "controls",
      label: "Controles",
      value: `${controls} de ${lines.controls.length}`,
      done: controls > 0,
    },
    {
      key: "stock",
      label: "Estoque",
      value: `${stock} de ${lines.stock.length}`,
      done: stock > 0,
    },
    {
      key: "occurrences",
      label: "Ocorrências",
      value: hasText(values.occurrencesText) ? "Preenchido" : "Vazio",
      done: hasText(values.occurrencesText),
    },
    {
      key: "nextShift",
      label: "Próximo turno",
      value: hasText(values.nextShiftText) ? "Preenchido" : "Vazio",
      done: hasText(values.nextShiftText),
    },
  ];
}
