"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useTransition } from "react";

import { CheckList } from "@/components/filters/CheckList";
import { ChipGroup } from "@/components/filters/ChipGroup";
import { FilterSheet } from "@/components/filters/FilterSheet";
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
      <span className="font-mono text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
        {title}
      </span>
      {children}
    </section>
  );
}

/** Filtros do histórico no celular. Aplica na hora: cada chip é uma ida ao servidor. */
export function HistoryFiltersSheet({
  open,
  onOpenChange,
  filters,
  shifts,
  items,
  total,
  sectorParam,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filters: Filters;
  shifts: readonly (ShiftChoice & { active?: boolean })[];
  items: readonly HistoryItemChoice[];
  total: number;
  sectorParam: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const { from, to, setFrom, setTo } = useRangeDraft(filters);
  const extras = sectorParam === null ? {} : { sector: sectorParam };
  const count = activeFilterCount(filters);

  function apply(patch: Partial<Filters>) {
    startTransition(() =>
      router.replace(buildHistoryHref({ ...filters, ...patch }, extras)),
    );
  }

  function setRange(nextFrom: string, nextTo: string) {
    setFrom(nextFrom);
    setTo(nextTo);
    if (isIsoDate(nextFrom) && isIsoDate(nextTo) && nextFrom <= nextTo) {
      apply({ period: "range", from: nextFrom, to: nextTo });
    }
  }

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
      onClear={() =>
        apply({ period: "7", shiftId: null, itemId: null, situation: "all" })
      }
      confirmLabel={seeText}
      liveRegion={pending ? "Atualizando histórico" : ""}
    >
      <SheetSection title="Período">
        <PeriodSegmented
          value={filters.period}
          from={from}
          to={to}
          onPeriod={(period: HistoryPeriod) => apply({ period })}
          onRange={setRange}
          variant="sheet"
        />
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
