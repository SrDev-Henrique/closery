import type { FilterOption } from "@/components/filters/types";

import { DESTINATION_OTHER } from "./limits";
import type { RequestPeriod, RequestStatusFilter } from "./requestFilters";
import { REQUEST_STATUS_LABEL } from "./status";
import type { FilterDestination, FilterItem, PersonChoice } from "./types";

// Opções do sheet de filtros e das pílulas de /solicitacoes. Puro, no molde do
// `historyOptions.ts` de Passagens: o sheet monta os controles daqui e o
// `activeFilters.ts` lê o rótulo da MESMA lista, então a pílula nunca diz uma
// coisa e o sheet outra.
export type { FilterOption };

/** Valor de "Todos os destinos", "Todas as pessoas" e "Todos os itens": o que a URL não carrega. */
export const ALL_VALUE = "all";

/** Os sete valores do filtro de status, na ordem do sheet ("Todos os status" primeiro). */
export const STATUS_OPTIONS: readonly {
  value: RequestStatusFilter;
  label: string;
}[] = [
  { value: "all", label: "Todos os status" },
  { value: "open", label: "Abertas" },
  { value: "not_cancelled", label: "Não canceladas" },
  { value: "requested", label: REQUEST_STATUS_LABEL.requested },
  { value: "in_transit", label: REQUEST_STATUS_LABEL.in_transit },
  { value: "delivered", label: REQUEST_STATUS_LABEL.delivered },
  { value: "cancelled", label: REQUEST_STATUS_LABEL.cancelled },
];

/** `label` é o texto da pílula e da lista; `short` cabe numa das quatro partes do segmented. */
export type PeriodOption = {
  value: RequestPeriod;
  label: string;
  short: string;
};

/** Período de criação. */
export const PERIOD_OPTIONS: readonly PeriodOption[] = [
  { value: "all", label: "Todo o período", short: "Todo" },
  { value: "7", label: "Últimos 7 dias", short: "7 dias" },
  { value: "30", label: "Últimos 30 dias", short: "30 dias" },
  { value: "range", label: "Intervalo", short: "Intervalo" },
];

/** Período da primeira entrega ("Entregue em"). */
export const DELIVERY_OPTIONS: readonly PeriodOption[] = [
  { value: "all", label: "Qualquer data", short: "Qualquer" },
  { value: "7", label: "Últimos 7 dias", short: "7 dias" },
  { value: "30", label: "Últimos 30 dias", short: "30 dias" },
  { value: "range", label: "Intervalo", short: "Intervalo" },
];

/**
 * Tudo que o sheet e as pílulas precisam saber além dos filtros. `allSectors`
 * é "Todos os setores" (o administrador sem setor escolhido): só nele o item de
 * mesmo nome em setores diferentes precisa do setor no rótulo.
 */
export type RequestFilterChoices = {
  destinations: readonly FilterDestination[];
  creators: readonly PersonChoice[];
  items: readonly FilterItem[];
  allSectors: boolean;
};

/** "Todos os destinos", os nomes (o inativo leva " (inativo)") e "Outro" por último. */
export function destinationOptions(
  destinations: readonly FilterDestination[],
): FilterOption[] {
  return [
    { value: ALL_VALUE, label: "Todos os destinos" },
    ...destinations.map((entry) => ({
      value: entry.id,
      label: entry.active ? entry.name : `${entry.name} (inativo)`,
    })),
    { value: DESTINATION_OTHER, label: "Outro" },
  ];
}

/** "Todas as pessoas" primeiro e os nomes (nunca o id: ui-rules §2.5). */
export function creatorOptions(
  creators: readonly PersonChoice[],
): FilterOption[] {
  return [
    { value: ALL_VALUE, label: "Todas as pessoas" },
    ...creators.map((person) => ({ value: person.id, label: person.name })),
  ];
}

/**
 * "Todos os itens" primeiro; "Nome (unidade)" nos demais. Com `allSectors` e o
 * mesmo nome em mais de um item, "Nome (unidade) · Setor" (o setor do próprio
 * item); sem repetição, ou num setor só, o setor não aparece.
 */
export function itemOptions(
  items: readonly FilterItem[],
  allSectors: boolean,
): FilterOption[] {
  const perName = new Map<string, number>();
  for (const entry of items) {
    perName.set(entry.name, (perName.get(entry.name) ?? 0) + 1);
  }
  return [
    { value: ALL_VALUE, label: "Todos os itens" },
    ...items.map((entry) => {
      const label = `${entry.name} (${entry.unit})`;
      const repeated = allSectors && (perName.get(entry.name) ?? 0) > 1;
      return {
        value: entry.id,
        label: repeated ? `${label} · ${entry.sectorName}` : label,
      };
    }),
  ];
}
