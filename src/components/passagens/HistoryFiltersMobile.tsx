"use client";

import { useState } from "react";

import { FiltersButton } from "@/components/filters/FiltersButton";
import { HistoryFiltersSheet } from "@/components/passagens/HistoryFiltersSheet";
import type { HistoryFilters } from "@/features/handovers/historyFilters";
import { activeFilterCount } from "@/features/handovers/historyPresentation";
import type {
  HistoryItemChoice,
  ShiftChoice,
} from "@/features/handovers/types";

/** Liga o botão de filtros do celular à folha; mantém o estado de abertura só no cliente. */
export function HistoryFiltersMobile({
  filters,
  shifts,
  items,
  total,
  sectorParam,
  today,
}: {
  filters: HistoryFilters;
  shifts: readonly (ShiftChoice & { active?: boolean })[];
  items: readonly HistoryItemChoice[];
  total: number;
  sectorParam: string | null;
  today: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <FiltersButton
        count={activeFilterCount(filters)}
        onClick={() => setOpen(true)}
      />
      <HistoryFiltersSheet
        open={open}
        onOpenChange={setOpen}
        filters={filters}
        shifts={shifts}
        items={items}
        total={total}
        sectorParam={sectorParam}
        today={today}
      />
    </>
  );
}
