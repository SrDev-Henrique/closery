import { correctionFieldLabel } from "./diff";
import { normalizeFreeText, normalizeItemNote } from "./fieldRules";
import { formatQuantity } from "./quantity";
import type { FieldValues, ItemLine } from "./types";

// O que o formulário da "Corrigir com motivo" mudou em relação à passagem confirmada, para o rail
// ("N campos alterados") e para o selo "Era X" de cada item. A comparação usa a MESMA normalização
// do servidor (`diffHandover`: espaço duplicado, só espaços e observação ausente = vazia), para o
// rail nunca prometer uma alteração que o servidor descarta nem esconder uma que ele grava
// (PD-E8). Puro: sem `server-only`, o cliente importa.

/** `detail`: "18 → 20" (quantidade), "observação" ou "texto". */
export type HandoverChangeRow = { key: string; label: string; detail: string };

const OTHER_NOTE = "outra obs.";

function quantityOf(values: FieldValues, itemId: string): number {
  return values.quantities[itemId] ?? 0;
}

function noteOf(values: FieldValues, itemId: string): string {
  return normalizeItemNote(values.notes[itemId] ?? "") ?? "";
}

/**
 * Uma linha por campo alterado: cada item na ordem de `items` (quantidade, depois observação), e
 * então as ocorrências e o próximo turno (a ordem do protótipo). Valor de item fora de `items` é
 * ignorado.
 */
export function handoverChanges(
  original: FieldValues,
  current: FieldValues,
  items: readonly ItemLine[],
): HandoverChangeRow[] {
  const rows: HandoverChangeRow[] = [];

  for (const line of items) {
    const before = quantityOf(original, line.itemId);
    const after = quantityOf(current, line.itemId);
    if (before !== after) {
      rows.push({
        key: `quantity:${line.itemId}`,
        label: line.name,
        detail: `${formatQuantity(before)} → ${formatQuantity(after)}`,
      });
    }
    if (noteOf(original, line.itemId) !== noteOf(current, line.itemId)) {
      rows.push({
        key: `note:${line.itemId}`,
        label: line.name,
        detail: "observação",
      });
    }
  }

  if (
    normalizeFreeText(original.occurrencesText) !==
    normalizeFreeText(current.occurrencesText)
  ) {
    rows.push({
      key: "occurrences",
      label: correctionFieldLabel("occurrences_text", null),
      detail: "texto",
    });
  }
  if (
    normalizeFreeText(original.nextShiftText) !==
    normalizeFreeText(current.nextShiftText)
  ) {
    rows.push({
      key: "nextShift",
      label: correctionFieldLabel("next_shift_text", null),
      detail: "texto",
    });
  }

  return rows;
}

/**
 * O que vai depois de "Era " no selo do item: o valor de antes quando a quantidade mudou, "outra
 * obs." quando só a observação mudou, null quando nada mudou (sem selo).
 */
export function changedFrom(
  original: FieldValues,
  current: FieldValues,
  itemId: string,
): string | null {
  const before = quantityOf(original, itemId);
  if (before !== quantityOf(current, itemId)) return formatQuantity(before);
  if (noteOf(original, itemId) !== noteOf(current, itemId)) return OTHER_NOTE;
  return null;
}

/** O título do cartão de alterações. */
export function changesTitle(count: number): string {
  if (count <= 0) return "Nenhuma alteração ainda";
  if (count === 1) return "1 campo alterado";
  return `${count} campos alterados`;
}
