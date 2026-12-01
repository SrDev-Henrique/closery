"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Check, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { PeriodSegmented } from "@/components/passagens/PeriodSegmented";
import { useRangeDraft } from "@/components/passagens/useRangeDraft";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import {
  buildHistoryHref,
  type HistoryFilters as Filters,
  type HistoryPeriod,
  type HistorySituationFilter,
} from "@/features/handovers/historyFilters";
import { activeFilterCount } from "@/features/handovers/historyPresentation";
import { isIsoDate } from "@/features/handovers/saoPaulo";
import type {
  HistoryItemChoice,
  ShiftChoice,
} from "@/features/handovers/types";
import { pluralize } from "@/lib/plural";

const ALL = "all";

type SheetOption = { value: string; label: string };

function ChipGroup({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly SheetOption[];
  onChange: (value: string) => void;
}) {
  return (
    <RadioGroup
      aria-label={label}
      value={value}
      onValueChange={(next) => onChange(String(next))}
      className="flex flex-wrap gap-2"
    >
      {options.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          className={`flex h-11 min-w-11 items-center justify-center rounded-full px-4 font-heading text-sm font-bold outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring ${
            value === option.value
              ? "bg-primary text-primary-foreground"
              : "bg-accent text-foreground"
          }`}
        >
          {option.label}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}

function ItemList({
  value,
  options,
  onChange,
}: {
  value: string;
  options: readonly SheetOption[];
  onChange: (value: string) => void;
}) {
  return (
    <RadioGroup
      aria-label="Item"
      value={value}
      onValueChange={(next) => onChange(String(next))}
      className="flex flex-col gap-1 rounded-[22px] bg-accent p-1"
    >
      {options.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          className={`flex min-h-[46px] items-center gap-2 rounded-[18px] px-2.5 text-left text-sm leading-[1.35] outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring ${
            value === option.value ? "font-semibold" : "font-normal"
          }`}
        >
          <Check
            aria-hidden="true"
            className={`size-4 flex-none ${value === option.value ? "opacity-100" : "opacity-0"}`}
          />
          {option.label}
        </Radio.Root>
      ))}
    </RadioGroup>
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
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        motionKind="drawer"
        showCloseButton={false}
        overlayClassName="bg-scrim backdrop-blur-none"
        aria-label="Filtros do histórico"
        className="max-h-[86%] gap-0 rounded-t-[32px] border-0 bg-card p-0 shadow-sheet"
      >
        <div className="flex justify-center pt-2.5 pb-0.5">
          <span
            aria-hidden="true"
            className="h-[5px] w-10 rounded-[9px] bg-muted-foreground/45"
          />
        </div>
        <div className="flex items-center justify-between px-5 pt-1.5 pb-2.5">
          <span className="font-heading text-[26px] leading-[normal] font-black tracking-[-0.02em]">
            Filtros
          </span>
          <button
            type="button"
            aria-label="Fechar filtros"
            onClick={() => onOpenChange(false)}
            className="-my-0.5 -mr-0.5 flex size-11 items-center justify-center rounded-full outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex size-10 items-center justify-center rounded-full bg-accent">
              <X aria-hidden="true" className="size-4" />
            </span>
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-5 pt-2 pb-5">
          <section className="flex flex-col gap-2.5">
            <span className="font-mono text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
              Período
            </span>
            <PeriodSegmented
              value={filters.period}
              from={from}
              to={to}
              onPeriod={(period: HistoryPeriod) => apply({ period })}
              onRange={setRange}
              variant="sheet"
            />
          </section>

          {shifts.length > 0 && (
            <section className="flex flex-col gap-2.5">
              <span className="font-mono text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
                Turno
              </span>
              <ChipGroup
                label="Turno"
                value={filters.shiftId ?? ALL}
                options={[
                  { value: ALL, label: "Todos os turnos" },
                  ...shifts.map((shift) => ({
                    value: shift.id,
                    label:
                      shift.active === false
                        ? `${shift.name} (inativo)`
                        : shift.name,
                  })),
                ]}
                onChange={(value) =>
                  apply({ shiftId: value === ALL ? null : value })
                }
              />
            </section>
          )}

          <section className="flex flex-col gap-2.5">
            <span className="font-mono text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
              Situação
            </span>
            <ChipGroup
              label="Situação"
              value={filters.situation}
              options={[
                { value: "all", label: "Todas" },
                { value: "delivered", label: "Entregues" },
                { value: "expected", label: "Esperadas" },
                { value: "awaiting", label: "Aguardando" },
                { value: "confirmed", label: "Confirmada" },
                { value: "unconfirmed", label: "Não confirmada" },
                { value: "missing", label: "Sem passagem" },
                { value: "corrected", label: "Corrigida" },
              ]}
              onChange={(value) =>
                apply({ situation: value as HistorySituationFilter })
              }
            />
          </section>

          {items.length > 0 && (
            <section className="flex flex-col gap-2.5">
              <span className="font-mono text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
                Item
              </span>
              <ItemList
                value={filters.itemId ?? ALL}
                options={[
                  { value: ALL, label: "Todos os itens" },
                  ...items.map((entry) => ({
                    value: entry.id,
                    label: entry.active
                      ? `${entry.name} (${entry.unit})`
                      : `${entry.name} (${entry.unit}) (inativo)`,
                  })),
                ]}
                onChange={(value) =>
                  apply({ itemId: value === ALL ? null : value })
                }
              />
            </section>
          )}
        </div>

        <div className="flex gap-2.5 border-t border-border px-5 pt-3 pb-5.5">
          <button
            type="button"
            onClick={() =>
              apply({
                period: "7",
                shiftId: null,
                itemId: null,
                situation: "all",
              })
            }
            className={`h-[52px] rounded-full bg-accent px-5 font-heading text-base font-bold outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring ${
              count === 0 ? "opacity-45" : ""
            }`}
          >
            Limpar
          </button>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="h-[52px] flex-1 rounded-full bg-primary font-heading text-base font-bold text-primary-foreground outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring"
          >
            {seeText}
          </button>
        </div>
        <span className="sr-only" aria-live="polite">
          {pending ? "Atualizando histórico" : ""}
        </span>
      </SheetContent>
    </Sheet>
  );
}
