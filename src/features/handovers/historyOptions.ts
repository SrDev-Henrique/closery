import type { FilterOption } from "@/components/filters/types";

import type { HistorySituationFilter } from "./historyFilters";
import type { HistoryItemChoice, ShiftChoice } from "./types";

export type { FilterOption };

/** Valor de "Todos os turnos", "Todos os itens" e "Todas" (situação): o que a URL não carrega. */
export const ALL_VALUE = "all";

/** As oito situações do histórico, na ordem da barra e da folha. */
export const SITUATION_OPTIONS: readonly {
  value: HistorySituationFilter;
  label: string;
}[] = [
  { value: "all", label: "Todas" },
  { value: "delivered", label: "Entregues" },
  { value: "expected", label: "Esperadas" },
  { value: "awaiting", label: "Aguardando" },
  { value: "confirmed", label: "Confirmada" },
  { value: "unconfirmed", label: "Não confirmada" },
  { value: "missing", label: "Sem passagem" },
  { value: "corrected", label: "Corrigida" },
];

/** "Todos os turnos" primeiro; o turno inativo escolhido pela URL aparece como "{nome} (inativo)". */
export function shiftOptions(
  shifts: readonly (ShiftChoice & { active?: boolean })[],
): FilterOption[] {
  return [
    { value: ALL_VALUE, label: "Todos os turnos" },
    ...shifts.map((shift) => ({
      value: shift.id,
      label: shift.active === false ? `${shift.name} (inativo)` : shift.name,
    })),
  ];
}

/** "Todos os itens" primeiro; "Nome (unidade)" e, se inativo, "Nome (unidade) (inativo)". */
export function itemOptions(
  items: readonly HistoryItemChoice[],
): FilterOption[] {
  return [
    { value: ALL_VALUE, label: "Todos os itens" },
    ...items.map((entry) => ({
      value: entry.id,
      label: entry.active
        ? `${entry.name} (${entry.unit})`
        : `${entry.name} (${entry.unit}) (inativo)`,
    })),
  ];
}
