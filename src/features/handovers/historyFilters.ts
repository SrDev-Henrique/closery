import { firstValue, type SearchParams } from "@/lib/searchParams";

import { HISTORY_MAX_DAYS } from "./limits";
import { addDays, daysBetween, isIsoDate } from "./saoPaulo";
import type { HistorySituation } from "./status";

export type HistoryPeriod = "7" | "30" | "range";
// "delivered" = confirmada + aguardando + não confirmada (tudo que foi entregue);
// "expected" = os pares de turno já encerrados (a entregue de cada um ou "sem passagem").
export type HistorySituationFilter =
  | "all"
  | "delivered"
  | "expected"
  | HistorySituation
  | "corrected";

// Valor de ?situacao= na URL (pt-BR).
export const SITUATION_PARAM: Readonly<Record<HistorySituationFilter, string>> =
  {
    all: "todas",
    awaiting: "aguardando",
    confirmed: "confirmada",
    unconfirmed: "nao-confirmada",
    missing: "sem-passagem",
    corrected: "corrigida",
    delivered: "entregues",
    expected: "esperadas",
  };

export type HistoryFilters = {
  period: HistoryPeriod;
  from: string; // "YYYY-MM-DD"
  to: string; // "YYYY-MM-DD"
  shiftId: string | null;
  situation: HistorySituationFilter;
  itemId: string | null; // só as passagens que têm linha desse item
};

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// uuid guardado em minúsculas; qualquer outra coisa vira "nenhum".
function uuidFrom(value: string | undefined): string | null {
  return value !== undefined && UUID.test(value) ? value.toLowerCase() : null;
}

function situationFromParam(param: string | undefined): HistorySituationFilter {
  const entry = Object.entries(SITUATION_PARAM).find(
    ([, value]) => value === param,
  );
  const key = entry?.[0];
  switch (key) {
    case "delivered":
    case "expected":
    case "awaiting":
    case "confirmed":
    case "unconfirmed":
    case "missing":
    case "corrected":
      return key;
    default:
      return "all";
  }
}

function lastDays(today: string, days: number): { from: string; to: string } {
  return { from: addDays(today, -(days - 1)), to: today };
}

/**
 * Ordena as pontas; `null` se o intervalo inteiro está no futuro; corta o fim
 * em hoje e o início na janela de `maxDays` (padrão HISTORY_MAX_DAYS: 93 dias
 * terminando no fim já cortado; `null` = sem janela; menos de 1 vale 1). As
 * três datas precisam ser YYYY-MM-DD reais (lança RangeError se não forem):
 * quem chama valida antes. É o mesmo corte do parse da URL e do campo de datas
 * da tela.
 */
export function clampHistoryRange(
  from: string,
  to: string,
  today: string,
  maxDays: number | null = HISTORY_MAX_DAYS,
): { from: string; to: string } | null {
  // Pontas invertidas são trocadas.
  const [low, high] = from <= to ? [from, to] : [to, from];
  // Intervalo inteiro no futuro não diz nada: volta ao padrão.
  if (low > today) return null;
  const end = high > today ? today : high;
  let start = low;
  if (maxDays !== null) {
    const window = Math.max(1, maxDays);
    if (daysBetween(start, end) + 1 > window) {
      start = addDays(end, -(window - 1));
    }
  }
  return { from: start, to: end };
}

// null = intervalo ausente ou inválido (cai nos últimos 7 dias).
function parseRange(
  params: SearchParams,
  today: string,
): { from: string; to: string } | null {
  const rawFrom = firstValue(params.de);
  const rawTo = firstValue(params.ate);
  if (
    rawFrom === undefined ||
    rawTo === undefined ||
    !isIsoDate(rawFrom) ||
    !isIsoDate(rawTo)
  ) {
    return null;
  }
  return clampHistoryRange(rawFrom, rawTo, today);
}

export type HistoryPeriodRange = Pick<HistoryFilters, "period" | "from" | "to">;

/**
 * O período da URL (`periodo`, `de`, `ate`), sempre válido: ausente ou lixo
 * = últimos 7 dias; `30` = últimos 30; `intervalo` com pontas trocadas, futuro
 * cortado e no máximo HISTORY_MAX_DAYS. Nunca lança. É o mesmo parse do
 * histórico e do dashboard.
 */
export function parseHistoryPeriod(
  params: SearchParams,
  today: string,
): HistoryPeriodRange {
  const period = firstValue(params.periodo);
  if (period === "30") return { period: "30", ...lastDays(today, 30) };
  const range = period === "intervalo" ? parseRange(params, today) : null;
  return range
    ? { period: "range", ...range }
    : { period: "7", ...lastDays(today, 7) };
}

/** Escreve o período na query: "7" (o padrão) não escreve nada. */
export function appendPeriodParams(
  query: URLSearchParams,
  range: HistoryPeriodRange,
): void {
  if (range.period === "30") query.set("periodo", "30");
  if (range.period === "range") {
    query.set("periodo", "intervalo");
    query.set("de", range.from);
    query.set("ate", range.to);
  }
}

/**
 * Lê os filtros da URL. Nada aqui lança: valor desconhecido cai no padrão
 * (últimos 7 dias, todos os turnos, todas as situações).
 */
export function parseHistoryFilters(
  params: SearchParams,
  today: string,
): HistoryFilters {
  return {
    ...parseHistoryPeriod(params, today),
    shiftId: uuidFrom(firstValue(params.turno)),
    situation: situationFromParam(firstValue(params.situacao)),
    itemId: uuidFrom(firstValue(params.item)),
  };
}

/** URL do histórico; omite o que é padrão (período 7, situação todas, sem turno nem item, página 1). */
export function buildHistoryHref(
  filters: HistoryFilters,
  extras: { sector?: string; page?: number } = {},
): string {
  const query = new URLSearchParams();
  appendPeriodParams(query, filters);
  if (filters.shiftId) query.set("turno", filters.shiftId);
  if (filters.situation !== "all") {
    query.set("situacao", SITUATION_PARAM[filters.situation]);
  }
  if (filters.itemId) query.set("item", filters.itemId);
  if (extras.sector) query.set("setor", extras.sector);
  if (extras.page !== undefined && extras.page > 1) {
    query.set("pagina", String(extras.page));
  }
  const text = query.toString();
  return text === "" ? "/passagens" : `/passagens?${text}`;
}
