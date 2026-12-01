"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import type { CSSProperties } from "react";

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

/** Período do histórico: segmented de 3 opções, na barra desktop ou no sheet do celular. As datas do Intervalo são do `DateRangeField`. */
export function PeriodSegmented({
  value,
  onPeriod,
  variant = "bar",
}: {
  value: HistoryPeriod;
  onPeriod: (period: HistoryPeriod) => void;
  variant?: "bar" | "sheet";
}) {
  const index = Math.max(
    0,
    OPTIONS.findIndex((option) => option.value === value),
  );
  const sheet = variant === "sheet";
  return (
    <RadioGroup
      aria-label="Período"
      value={value}
      onValueChange={(next) => onPeriod(String(next) as HistoryPeriod)}
      className={cn(
        "relative flex h-11 items-stretch rounded-full p-1",
        sheet ? "w-full bg-accent" : "w-[330px] bg-seg",
      )}
      style={{ "--i": index } as CSSProperties}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1 bottom-1 left-[calc(4px+var(--i)*((100%-8px)/3))] w-[calc((100%-8px)/3)] rounded-full bg-thumb shadow-thumb"
      />
      {OPTIONS.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          className={cn(
            "relative z-10 inline-flex min-w-0 flex-1 items-center justify-center rounded-full text-center font-heading text-sm leading-[normal] whitespace-nowrap outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring",
            // No celular o alvo cobre a altura toda da faixa (44px), por cima do preenchimento dela;
            // o anel de foco é desenhado na pílula visível (o thumb, 4px para dentro), não no alvo.
            sheet &&
              "-my-1 h-11 focus-visible:outline-none focus-visible:ring-0 after:pointer-events-none after:absolute after:inset-x-0 after:inset-y-1 after:rounded-full focus-visible:after:outline-2 focus-visible:after:outline-solid focus-visible:after:outline-transparent focus-visible:after:ring-2 focus-visible:after:ring-ring",
            option.value === value
              ? "font-bold text-thumb-foreground"
              : "font-medium text-foreground",
          )}
        >
          {sheet ? option.short : option.label}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
