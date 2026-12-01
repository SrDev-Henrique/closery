"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { FilterPill } from "@/components/passagens/FilterPill";
import { PeriodSegmented } from "@/components/passagens/PeriodSegmented";
import { useRangeDraft } from "@/components/passagens/useRangeDraft";
import {
  buildHistoryHref,
  type HistoryFilters as Filters,
  type HistoryPeriod,
  type HistorySituationFilter,
} from "@/features/handovers/historyFilters";
import {
  ALL_VALUE,
  itemOptions,
  SITUATION_OPTIONS,
  shiftOptions,
} from "@/features/handovers/historyOptions";
import { activeFilterCount } from "@/features/handovers/historyPresentation";
import { isIsoDate } from "@/features/handovers/saoPaulo";
import type {
  HistoryItemChoice,
  ShiftChoice,
} from "@/features/handovers/types";

/**
 * Filtros do histórico no desktop. A URL é a única fonte de verdade: cada escolha chama
 * `router.replace` com o href canônico e volta à página 1. Estado local só para as datas que a
 * pessoa está digitando (uma data parcial não navega).
 */
export function HistoryFilters({
  filters,
  shifts,
  items = [],
  sectorParam,
}: {
  filters: Filters;
  shifts: readonly (ShiftChoice & { active?: boolean })[];
  items?: readonly HistoryItemChoice[];
  sectorParam: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const { from, to, setFrom, setTo } = useRangeDraft(filters);
  const extras = sectorParam === null ? {} : { sector: sectorParam };

  function apply(patch: Partial<Filters>) {
    const href = buildHistoryHref({ ...filters, ...patch }, extras);
    startTransition(() => router.replace(href));
  }

  function setRange(nextFrom: string, nextTo: string) {
    setFrom(nextFrom);
    setTo(nextTo);
    if (isIsoDate(nextFrom) && isIsoDate(nextTo) && nextFrom <= nextTo) {
      apply({ period: "range", from: nextFrom, to: nextTo });
    }
  }

  const shiftChoices = shiftOptions(shifts);
  const itemChoices = itemOptions(items);

  const clearHref = buildHistoryHref(
    { ...filters, period: "7", shiftId: null, itemId: null, situation: "all" },
    extras,
  );

  return (
    <div className="flex flex-col gap-4 max-md:hidden">
      <div className="flex flex-wrap items-center gap-2.5">
        <PeriodSegmented
          value={filters.period}
          from={from}
          to={to}
          onPeriod={(period: HistoryPeriod) => apply({ period })}
          onRange={setRange}
        />
        {shifts.length > 0 && (
          <FilterPill
            label="Turno"
            value={filters.shiftId ?? ALL_VALUE}
            options={shiftChoices}
            onSelect={(value) =>
              apply({ shiftId: value === ALL_VALUE ? null : value })
            }
            popupMinWidth={220}
          />
        )}
        {items.length > 0 && (
          <FilterPill
            label="Item"
            value={filters.itemId ?? ALL_VALUE}
            options={itemChoices}
            onSelect={(value) =>
              apply({ itemId: value === ALL_VALUE ? null : value })
            }
            popupMinWidth={320}
          />
        )}
        <FilterPill
          label="Situação"
          value={filters.situation}
          options={SITUATION_OPTIONS}
          onSelect={(value) =>
            apply({ situation: value as HistorySituationFilter })
          }
          popupMinWidth={220}
        />
        {activeFilterCount(filters) > 0 && (
          <Link
            href={clearHref}
            className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 font-heading text-sm leading-[normal] font-bold text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X aria-hidden="true" className="size-3.5" />
            Limpar filtros
          </Link>
        )}
      </div>
      <span className="sr-only" aria-live="polite">
        {pending ? "Atualizando histórico" : ""}
      </span>
    </div>
  );
}
