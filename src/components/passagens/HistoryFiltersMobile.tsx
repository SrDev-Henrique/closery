"use client";

import { useState } from "react";

import { FiltersButton } from "@/components/filters/FiltersButton";
import { HistoryFiltersSheet } from "@/components/passagens/HistoryFiltersSheet";
import { useHistoryScope } from "@/components/passagens/HistoryScope";
import { activeFilterCount } from "@/features/handovers/historyPresentation";
import type {
  HistoryItemChoice,
  ShiftChoice,
} from "@/features/handovers/types";

/**
 * Liga o botão de filtros do celular à folha; mantém o estado de abertura só no cliente. O contador do
 * botão conta o valor otimista (o que a pessoa acabou de escolher), nunca o do servidor.
 */
export function HistoryFiltersMobile({
  shifts,
  items,
  total,
  today,
}: {
  shifts: readonly (ShiftChoice & { active?: boolean })[];
  items: readonly HistoryItemChoice[];
  total: number;
  today: string;
}) {
  const [open, setOpen] = useState(false);
  const { filters } = useHistoryScope();
  return (
    <>
      <FiltersButton
        count={activeFilterCount(filters)}
        onClick={() => setOpen(true)}
      />
      <HistoryFiltersSheet
        open={open}
        onOpenChange={setOpen}
        shifts={shifts}
        items={items}
        total={total}
        today={today}
      />
    </>
  );
}
