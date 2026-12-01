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

/** Período do histórico: segmented de 3 opções, na barra desktop ou no sheet do celular. */
export function PeriodSegmented({
  value,
  from,
  to,
  onPeriod,
  onRange,
  variant = "bar",
}: {
  value: HistoryPeriod;
  from: string;
  to: string;
  onPeriod: (period: HistoryPeriod) => void;
  onRange: (from: string, to: string) => void;
  variant?: "bar" | "sheet";
}) {
  const index = Math.max(
    0,
    OPTIONS.findIndex((option) => option.value === value),
  );
  const sheet = variant === "sheet";
  return (
    <div className="flex flex-col gap-2">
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
      {value === "range" && (
        <div
          className={cn("grid gap-2", sheet ? "grid-cols-2" : "grid-cols-2")}
        >
          <label className="flex flex-col gap-1 rounded-[18px] bg-accent px-3.5 py-2.5 focus-within:ring-2 focus-within:ring-ring">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
              De
            </span>
            <input
              type="date"
              value={from}
              onChange={(event) => onRange(event.target.value, to)}
              className="min-w-0 border-0 bg-transparent font-heading text-base md:text-base font-bold outline-none"
            />
          </label>
          <label className="flex flex-col gap-1 rounded-[18px] bg-accent px-3.5 py-2.5 focus-within:ring-2 focus-within:ring-ring">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
              Até
            </span>
            <input
              type="date"
              value={to}
              onChange={(event) => onRange(from, event.target.value)}
              className="min-w-0 border-0 bg-transparent font-heading text-base md:text-base font-bold outline-none"
            />
          </label>
        </div>
      )}
    </div>
  );
}
