"use client";

import { Segmented, type SegmentedOption } from "@/components/ui/segmented";
import type { HistoryPeriod } from "@/features/handovers/historyFilters";

const OPTIONS: readonly {
  value: HistoryPeriod;
  label: string;
  short: string;
}[] = [
  { value: "7", label: "Últimos 7 dias", short: "7 dias" },
  { value: "30", label: "Últimos 30 dias", short: "30 dias" },
  { value: "range", label: "Intervalo", short: "Intervalo" },
];

/**
 * Período do histórico: o `Segmented` compartilhado no layout `equal`, tamanho `sm` (trilho de 44)
 * e anel de foco só na pílula. Na barra (desktop) tem 330px em `seg` e rótulos longos de 14px; no
 * sheet (celular) ocupa 100% em `accent` e usa os rótulos curtos de 13px. O thumb desliza com a
 * mola do seletor do Início. As datas do Intervalo são do `DateRangeField`.
 */
export function PeriodSegmented({
  value,
  onPeriod,
  variant = "bar",
}: {
  value: HistoryPeriod;
  onPeriod: (period: HistoryPeriod) => void;
  variant?: "bar" | "sheet";
}) {
  const sheet = variant === "sheet";
  const options: SegmentedOption[] = OPTIONS.map((option) => {
    const text = sheet ? option.short : option.label;
    return { id: option.value, name: text, label: text };
  });
  return (
    <Segmented
      options={options}
      value={value}
      onValueChange={(id) => onPeriod(id as HistoryPeriod)}
      label="Período"
      layout="equal"
      size="sm"
      focusRing="pill"
      className={sheet ? "w-full bg-accent" : "w-[330px]"}
      itemClassName={
        sheet ? "text-[13px] leading-[normal]" : "px-0 text-sm leading-[normal]"
      }
    />
  );
}
