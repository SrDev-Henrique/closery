import type { FieldChange, FieldValues, ItemLine } from "./types";

// Valores controlados do formulário da passagem. Puro: o `HandoverForm` e o
// `CorrectionForm` compartilham isto (antes cada um tinha a sua cópia).

export function initialValues(state: {
  controls: readonly ItemLine[];
  stock: readonly ItemLine[];
  occurrencesText: string;
  nextShiftText: string;
}): FieldValues {
  const lines = [...state.controls, ...state.stock];
  return {
    occurrencesText: state.occurrencesText,
    nextShiftText: state.nextShiftText,
    quantities: Object.fromEntries(
      lines.map((line) => [line.itemId, line.quantity]),
    ),
    notes: Object.fromEntries(lines.map((line) => [line.itemId, line.note])),
  };
}

export function applyChange(
  values: FieldValues,
  change: FieldChange,
): FieldValues {
  switch (change.field) {
    case "occurrences":
      return { ...values, occurrencesText: change.value };
    case "nextShift":
      return { ...values, nextShiftText: change.value };
    case "quantity":
      return {
        ...values,
        quantities: { ...values.quantities, [change.itemId]: change.value },
      };
    case "note":
      return {
        ...values,
        notes: { ...values.notes, [change.itemId]: change.value },
      };
  }
}

// A semântica de sempre do `CorrectionForm`: comparação por JSON (as chaves
// existentes mantêm a ordem em que entraram, então alterar e voltar é igual).
export function sameValues(a: FieldValues, b: FieldValues): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
