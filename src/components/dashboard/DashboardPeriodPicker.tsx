"use client";

import { cn } from "cn";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Field, FieldError } from "@/components/ui/field";
import { linkExtras } from "@/features/dashboard/links";
import {
  buildDashboardHref,
  dashboardPresetHref,
  validateRangeInput,
} from "@/features/dashboard/period";
import type { HistoryPeriodRange } from "@/features/handovers/historyFilters";

type RangeError = { field: "from" | "to"; message: string };

// O segmentado do período: trilho de 48 em `seg` (360 de largura, 100% no celular) e três opções iguais.
// A opção ativa leva o thumb (`bg-thumb`, como o `SectorPicker`), sem deslizar: o estado ativo basta. Abaixo
// de 860 o alvo de toque sobe a 44 (`max-md:h-11`, por cima do preenchimento do trilho).
const TRACK_CLASS =
  "flex h-12 w-[360px] max-w-full flex-none rounded-full bg-seg p-1 max-md:w-full";
const ITEM_CLASS =
  "flex min-w-0 flex-1 cursor-pointer items-center justify-center rounded-full px-1 font-heading text-[15px] leading-[normal] font-medium whitespace-nowrap text-foreground no-underline outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset max-md:-my-0.5 max-md:h-11";
const ACTIVE_CLASS =
  "bg-thumb font-bold text-thumb-foreground shadow-thumb hover:bg-thumb";

// Os dois atalhos mostram o texto curto no celular, mas o nome acessível é sempre o completo: o `aria-label`
// do link e os dois textos escondidos do leitor de tela.
const PRESETS = [
  { value: "7", label: "Últimos 7 dias", short: "7 dias" },
  { value: "30", label: "Últimos 30 dias", short: "30 dias" },
] as const;

// A pílula de data: 48 de altura em `card`, o rótulo mono ("DE", "ATÉ") e o campo em Satoshi 15/700.
const DATE_PILL_CLASS =
  "flex h-12 items-center gap-2.5 rounded-full bg-card px-4 text-card-foreground";
const DATE_CAPTION_CLASS =
  "font-mono text-[11px] leading-[normal] font-medium tracking-[0.06em] text-muted-foreground uppercase";
const DATE_INPUT_CLASS =
  "h-full w-[136px] min-w-0 border-0 bg-transparent p-0 font-heading text-[15px] leading-[normal] font-bold text-foreground outline-none max-md:w-full";

// Período do dashboard: dois atalhos (links) e um intervalo (disclosure). O
// intervalo é validado aqui antes de navegar e nunca volta em silêncio para
// outro período; o servidor continua corrigindo o que chegar (defesa).
export function DashboardPeriodPicker({
  period,
  today,
  sectorParam,
}: {
  period: HistoryPeriodRange;
  today: string;
  sectorParam: string | null;
}) {
  const router = useRouter();
  const formId = useId();
  const fromErrorId = useId();
  const toErrorId = useId();
  const [open, setOpen] = useState(period.period === "range");
  const [from, setFrom] = useState(period.from);
  const [to, setTo] = useState(period.to);
  const [error, setError] = useState<RangeError | null>(null);
  const extras = linkExtras(sectorParam);

  function apply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateRangeInput(from, to, today);
    if (!result.ok) {
      setError({ field: result.field, message: result.message });
      return;
    }
    setError(null);
    router.push(buildDashboardHref(result.range, extras));
  }

  const isRange = period.period === "range";
  const fromInvalid = error?.field === "from";
  const toInvalid = error?.field === "to";

  return (
    <nav
      aria-label="Período"
      className="flex flex-wrap items-start gap-2.5 max-md:flex-col max-md:items-stretch"
    >
      <div className={TRACK_CLASS}>
        {PRESETS.map((preset) => {
          const active = period.period === preset.value;
          return (
            <Link
              key={preset.value}
              href={dashboardPresetHref(preset.value, extras)}
              aria-label={preset.label}
              aria-current={active ? "page" : undefined}
              className={cn(ITEM_CLASS, active && ACTIVE_CLASS)}
            >
              <span aria-hidden="true" className="max-md:hidden">
                {preset.label}
              </span>
              <span aria-hidden="true" className="md:hidden">
                {preset.short}
              </span>
            </Link>
          );
        })}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={formId}
          onClick={() => setOpen((current) => !current)}
          className={cn(ITEM_CLASS, isRange && ACTIVE_CLASS)}
        >
          Intervalo
        </button>
      </div>
      <form
        id={formId}
        hidden={!open}
        noValidate
        onSubmit={apply}
        aria-label="Intervalo do período"
        aria-current={isRange ? "true" : undefined}
        className="flex flex-wrap items-start gap-2.5 max-md:flex-col max-md:items-stretch"
      >
        <Field
          data-invalid={fromInvalid ? "true" : undefined}
          className="w-auto gap-1.5"
        >
          <label
            className={cn(
              DATE_PILL_CLASS,
              fromInvalid
                ? "ring-2 ring-destructive"
                : "focus-within:ring-2 focus-within:ring-ring",
            )}
          >
            <span className={DATE_CAPTION_CLASS}>De</span>
            <input
              type="date"
              max={today}
              value={from}
              aria-invalid={fromInvalid ? true : undefined}
              aria-describedby={fromInvalid ? fromErrorId : undefined}
              onChange={(event) => {
                setFrom(event.target.value);
                setError(null);
              }}
              className={DATE_INPUT_CLASS}
            />
          </label>
          {fromInvalid && (
            <FieldError id={fromErrorId}>{error.message}</FieldError>
          )}
        </Field>
        <Field
          data-invalid={toInvalid ? "true" : undefined}
          className="w-auto gap-1.5"
        >
          <label
            className={cn(
              DATE_PILL_CLASS,
              toInvalid
                ? "ring-2 ring-destructive"
                : "focus-within:ring-2 focus-within:ring-ring",
            )}
          >
            <span className={DATE_CAPTION_CLASS}>Até</span>
            <input
              type="date"
              max={today}
              value={to}
              aria-invalid={toInvalid ? true : undefined}
              aria-describedby={toInvalid ? toErrorId : undefined}
              onChange={(event) => {
                setTo(event.target.value);
                setError(null);
              }}
              className={DATE_INPUT_CLASS}
            />
          </label>
          {toInvalid && <FieldError id={toErrorId}>{error.message}</FieldError>}
        </Field>
        <Button type="submit" size="pill" className="text-[15px]">
          Aplicar intervalo
        </Button>
      </form>
    </nav>
  );
}
