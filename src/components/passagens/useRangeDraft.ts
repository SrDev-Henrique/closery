"use client";

import { useState } from "react";

import type { HistoryFilters } from "@/features/handovers/historyFilters";

/**
 * Rascunho das datas do Intervalo. A URL manda: quando período, início ou fim vindos dela mudam
 * (Limpar filtros, correção do servidor, outro setor), o rascunho acompanha. É o padrão do React
 * de ajustar o estado durante o render, sem `useEffect` e sem remontar o campo, então quem está
 * digitando não perde o foco. Uma data parcial (que não navega) continua só no rascunho.
 */
export function useRangeDraft(
  filters: Pick<HistoryFilters, "period" | "from" | "to">,
) {
  const key = `${filters.period}|${filters.from}|${filters.to}`;
  const [seen, setSeen] = useState(key);
  const [from, setFrom] = useState(filters.from);
  const [to, setTo] = useState(filters.to);
  if (seen !== key) {
    setSeen(key);
    setFrom(filters.from);
    setTo(filters.to);
  }
  return { from, to, setFrom, setTo };
}
