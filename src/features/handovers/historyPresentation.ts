// Apresentação pura do histórico (spec §5.2): agrupamento por dia, janela de páginas,
// contagem de filtros ativos e inclinação estável do avatar. Sem I/O e sem relógio escondido:
// `now` entra por parâmetro, para que a hidratação e o pixel vejam o mesmo resultado.

import type { HistoryRow } from "./history";
import type { HistoryFilters } from "./historyFilters";
import {
  addDays,
  formatDateBR,
  SAO_PAULO_TIME_ZONE,
  todayInSaoPaulo,
} from "./saoPaulo";

export type HistoryDayGroup = {
  key: string;
  label: string;
  date: string;
  rows: HistoryRow[];
};

const DAY_LABEL = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long",
  day: "numeric",
  month: "short",
  timeZone: SAO_PAULO_TIME_ZONE,
});

function capitalize(value: string): string {
  return value === ""
    ? value
    : value.charAt(0).toLocaleUpperCase("pt-BR") + value.slice(1);
}

function dayLabel(isoDate: string): string {
  const parts = new Map(
    DAY_LABEL.formatToParts(new Date(`${isoDate}T12:00:00-03:00`)).map(
      (part) => [part.type, part.value],
    ),
  );
  const weekday = capitalize(parts.get("weekday") ?? "");
  const day = parts.get("day") ?? "";
  const month = (parts.get("month") ?? "").replace(/\.$/, "");
  return `${weekday}, ${day} ${month}`;
}

/** Grupos por dia operacional, preservando a ordem já ordenada das linhas da página. */
export function groupHistoryByDay(
  rows: readonly HistoryRow[],
  now: Date,
): HistoryDayGroup[] {
  const today = todayInSaoPaulo(now);
  const yesterday = addDays(today, -1);
  const groups: HistoryDayGroup[] = [];
  for (const row of rows) {
    let group = groups.at(-1);
    if (!group || group.key !== row.operationalDate) {
      group = {
        key: row.operationalDate,
        label:
          row.operationalDate === today
            ? "Hoje"
            : row.operationalDate === yesterday
              ? "Ontem"
              : dayLabel(row.operationalDate),
        date: formatDateBR(row.operationalDate),
        rows: [],
      };
      groups.push(group);
    }
    group.rows.push(row);
  }
  return groups;
}

/** 1, 2, 3, 4, 5 … 20 na primeira página; 1 … 9 10 11 … 20 no meio; 1 … 16…20 no fim. */
export function pageWindow(
  page: number,
  pageCount: number,
): (number | "gap")[] {
  if (pageCount <= 7)
    return Array.from(
      { length: Math.max(0, pageCount) },
      (_, index) => index + 1,
    );
  const from = Math.max(2, Math.min(page - 1, pageCount - 4));
  const to = Math.min(pageCount - 1, Math.max(page + 1, 5));
  const out: (number | "gap")[] = [1];
  if (from > 2) out.push("gap");
  for (let index = from; index <= to; index++) out.push(index);
  if (to < pageCount - 1) out.push("gap");
  out.push(pageCount);
  return out;
}

/** Um "Intervalo" conta como filtro ativo mesmo que cubra exatamente 7 dias. */
export function activeFilterCount(filters: HistoryFilters): number {
  return (
    (filters.period !== "7" ? 1 : 0) +
    (filters.shiftId === null ? 0 : 1) +
    (filters.itemId === null ? 0 : 1) +
    (filters.situation === "all" ? 0 : 1)
  );
}

/** Inclinação estável por linha (−4° a 4°), derivada da chave: nunca `Math.random()`. */
export function avatarTilt(key: string): string {
  let hash = 0;
  for (let index = 0; index < key.length; index++) {
    hash = (hash * 31 + key.charCodeAt(index)) | 0;
  }
  const tenths = (hash >>> 0) % 81;
  return `${(tenths - 40) / 10}deg`;
}
