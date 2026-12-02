import { formatDateBR, isIsoDate } from "@/features/handovers/saoPaulo";

import {
  creatorOptions,
  DELIVERY_OPTIONS,
  destinationOptions,
  type FilterOption,
  itemOptions,
  PERIOD_OPTIONS,
  type PeriodOption,
  type RequestFilterChoices,
  STATUS_OPTIONS,
} from "./filterOptions";
import type { RequestDateRange, RequestFilters } from "./requestFilters";

// As pílulas dos filtros ativos (só no desktop) e o contador do botão
// "Filtros". Puro: o `ActiveFilterChips` desenha o que sai daqui e o clique
// aplica o `reset` pelo escopo.

export type ActiveFilterKey =
  | "status"
  | "stale"
  | "destination"
  | "period"
  | "delivery"
  | "creator"
  | "item";

export type ActiveFilter = {
  key: ActiveFilterKey;
  /** "Status", "Paradas", "Destino", "Período", "Entregue em", "Quem criou", "Item" (a tela põe em maiúsculas por CSS). */
  label: string;
  /** O rótulo da opção; Paradas = "Só as paradas"; intervalo = "dd/mm/aaaa a dd/mm/aaaa". */
  value: string;
  /** "Remover filtro {label}: {value}". */
  ariaLabel: string;
  /** O patch que volta só esse filtro ao padrão. */
  reset: Partial<RequestFilters>;
};

/** O que a pílula diz quando a URL traz um valor que as escolhas não têm (nunca o id: ui-rules §2.5). */
const UNKNOWN_LABEL = "Indisponível";

const NO_RANGE: RequestDateRange = { period: "all", from: null, to: null };

function optionLabel(options: readonly FilterOption[], value: string): string {
  return (
    options.find((option) => option.value === value)?.label ?? UNKNOWN_LABEL
  );
}

// null = filtro desligado. Intervalo com as duas datas válidas mostra as datas;
// sem elas (nunca vem da URL) cai no rótulo "Intervalo".
function periodValue(
  range: RequestDateRange,
  options: readonly PeriodOption[],
): string | null {
  if (range.period === "all") return null;
  if (
    range.period === "range" &&
    range.from !== null &&
    range.to !== null &&
    isIsoDate(range.from) &&
    isIsoDate(range.to)
  ) {
    return `${formatDateBR(range.from)} a ${formatDateBR(range.to)}`;
  }
  return options.find((option) => option.value === range.period)?.label ?? null;
}

/**
 * Uma pílula por filtro diferente do padrão, na ordem das pílulas do
 * protótipo (Status, Paradas, Destino, Período, Entregue em, Quem criou,
 * Item). A busca, a visão, a página e os limites não são filtros.
 */
export function activeRequestFilters(
  filters: RequestFilters,
  choices: RequestFilterChoices,
): ActiveFilter[] {
  const pills: ActiveFilter[] = [];
  const add = (
    key: ActiveFilterKey,
    label: string,
    value: string,
    reset: Partial<RequestFilters>,
  ) => {
    pills.push({
      key,
      label,
      value,
      ariaLabel: `Remover filtro ${label}: ${value}`,
      reset,
    });
  };

  if (filters.status !== "all") {
    add("status", "Status", optionLabel(STATUS_OPTIONS, filters.status), {
      status: "all",
    });
  }
  if (filters.stale) {
    add("stale", "Paradas", "Só as paradas", { stale: false });
  }
  if (filters.destination !== null) {
    add(
      "destination",
      "Destino",
      optionLabel(
        destinationOptions(choices.destinations),
        filters.destination,
      ),
      { destination: null },
    );
  }
  const period = periodValue(
    { period: filters.period, from: filters.from, to: filters.to },
    PERIOD_OPTIONS,
  );
  if (period !== null) {
    add("period", "Período", period, { period: "all", from: null, to: null });
  }
  const delivery = periodValue(filters.delivery, DELIVERY_OPTIONS);
  if (delivery !== null) {
    add("delivery", "Entregue em", delivery, { delivery: NO_RANGE });
  }
  if (filters.creatorId !== null) {
    add(
      "creator",
      "Quem criou",
      optionLabel(creatorOptions(choices.creators), filters.creatorId),
      { creatorId: null },
    );
  }
  if (filters.itemId !== null) {
    add(
      "item",
      "Item",
      optionLabel(
        itemOptions(choices.items, choices.allSectors),
        filters.itemId,
      ),
      { itemId: null },
    );
  }
  return pills;
}

/**
 * O número do botão "Filtros": cada filtro diferente do padrão, sem a busca
 * (SO-D2: a busca tem a própria caixa). Um "Intervalo" conta mesmo que cubra
 * exatamente 7 dias.
 */
export function activeRequestFilterCount(filters: RequestFilters): number {
  return (
    (filters.status !== "all" ? 1 : 0) +
    (filters.stale ? 1 : 0) +
    (filters.destination !== null ? 1 : 0) +
    (filters.period !== "all" ? 1 : 0) +
    (filters.delivery.period !== "all" ? 1 : 0) +
    (filters.creatorId !== null ? 1 : 0) +
    (filters.itemId !== null ? 1 : 0)
  );
}
