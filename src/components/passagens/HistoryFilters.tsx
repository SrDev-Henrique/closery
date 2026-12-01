"use client";

import { DateRangeField } from "@/components/filters/DateRangeField";
import { FilterPill } from "@/components/passagens/FilterPill";
import {
  ClearFiltersButton,
  useHistoryScope,
} from "@/components/passagens/HistoryScope";
import { PeriodSegmented } from "@/components/passagens/PeriodSegmented";
import type {
  HistoryPeriod,
  HistorySituationFilter,
} from "@/features/handovers/historyFilters";
import {
  ALL_VALUE,
  itemOptions,
  SITUATION_OPTIONS,
  shiftOptions,
} from "@/features/handovers/historyOptions";
import { activeFilterCount } from "@/features/handovers/historyPresentation";
import type {
  HistoryItemChoice,
  ShiftChoice,
} from "@/features/handovers/types";

/**
 * Filtros do histórico no desktop. A URL é a única fonte de verdade; o valor que a pessoa acabou de
 * escolher aparece na hora (o escopo otimista, `HistoryScope`) e cada escolha chama `router.replace` com
 * o href canônico, de volta à página 1. O rascunho das datas é do `DateRangeField`.
 */
export function HistoryFilters({
  shifts,
  items = [],
  today,
}: {
  shifts: readonly (ShiftChoice & { active?: boolean })[];
  items?: readonly HistoryItemChoice[];
  today: string;
}) {
  const { filters, apply } = useHistoryScope();

  const shiftChoices = shiftOptions(shifts);
  const itemChoices = itemOptions(items);

  return (
    <div className="flex flex-col gap-3 max-md:hidden">
      <div className="flex flex-wrap items-center gap-2.5">
        <PeriodSegmented
          value={filters.period}
          onPeriod={(period: HistoryPeriod) => apply({ period })}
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
          <ClearFiltersButton variant="text" />
        )}
      </div>
      {filters.period === "range" && (
        <DateRangeField
          from={filters.from}
          to={filters.to}
          today={today}
          skin="pill"
          onRange={(from, to) => apply({ period: "range", from, to })}
        />
      )}
    </div>
  );
}
