"use client";

import type { ReactNode } from "react";

import { CheckList } from "@/components/filters/CheckList";
import { ChipGroup } from "@/components/filters/ChipGroup";
import { DateRangeField } from "@/components/filters/DateRangeField";
import { FilterSheet } from "@/components/filters/FilterSheet";
import { useHistoryScope } from "@/components/passagens/HistoryScope";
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
import { pluralize } from "@/lib/plural";

function SheetSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2.5">
      <span className="font-mono text-[12px] leading-none font-medium uppercase tracking-[0.06em] text-muted-foreground">
        {title}
      </span>
      {children}
    </section>
  );
}

/**
 * Filtros do histórico no celular. Aplica na hora: cada chip mostra a escolha antes da resposta (o escopo
 * otimista) e é uma ida ao servidor. "Ver N" é sempre o total que o servidor mandou.
 */
export function HistoryFiltersSheet({
  open,
  onOpenChange,
  shifts,
  items,
  total,
  today,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shifts: readonly (ShiftChoice & { active?: boolean })[];
  items: readonly HistoryItemChoice[];
  total: number;
  today: string;
}) {
  const { filters, apply, clear } = useHistoryScope();
  const count = activeFilterCount(filters);

  const seeText =
    total === 0
      ? "Nenhuma passagem"
      : `Ver ${pluralize(total, "passagem", "passagens")}`;

  return (
    <FilterSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Filtros"
      ariaLabel="Filtros do histórico"
      clearLabel="Limpar"
      clearDisabled={count === 0}
      onClear={clear}
      confirmLabel={seeText}
    >
      <SheetSection title="Período">
        <div className="flex flex-col gap-2.5">
          <PeriodSegmented
            value={filters.period}
            onPeriod={(period: HistoryPeriod) => apply({ period })}
            variant="sheet"
          />
          {filters.period === "range" && (
            <DateRangeField
              from={filters.from}
              to={filters.to}
              today={today}
              skin="card"
              onRange={(from, to) => apply({ period: "range", from, to })}
            />
          )}
        </div>
      </SheetSection>

      {shifts.length > 0 && (
        <SheetSection title="Turno">
          <ChipGroup
            label="Turno"
            value={filters.shiftId ?? ALL_VALUE}
            options={shiftOptions(shifts)}
            onChange={(value) =>
              apply({ shiftId: value === ALL_VALUE ? null : value })
            }
          />
        </SheetSection>
      )}

      <SheetSection title="Situação">
        <ChipGroup
          label="Situação"
          value={filters.situation}
          options={SITUATION_OPTIONS}
          onChange={(value) =>
            apply({ situation: value as HistorySituationFilter })
          }
        />
      </SheetSection>

      {items.length > 0 && (
        <SheetSection title="Item">
          <CheckList
            label="Item"
            value={filters.itemId ?? ALL_VALUE}
            options={itemOptions(items)}
            onChange={(value) =>
              apply({ itemId: value === ALL_VALUE ? null : value })
            }
          />
        </SheetSection>
      )}
    </FilterSheet>
  );
}
