"use client";

import { ClockAlert } from "lucide-react";
import type { ReactNode } from "react";

import { CheckList } from "@/components/filters/CheckList";
import { ChipGroup } from "@/components/filters/ChipGroup";
import { DateRangeField } from "@/components/filters/DateRangeField";
import { FilterSheet } from "@/components/filters/FilterSheet";
import { SheetSection } from "@/components/filters/SheetSection";
import { SwitchRow } from "@/components/filters/SwitchRow";
import { Segmented, type SegmentedOption } from "@/components/ui/segmented";
import { addDays } from "@/features/handovers/saoPaulo";
import { activeRequestFilterCount } from "@/features/requests/activeFilters";
import {
  ALL_VALUE,
  creatorOptions,
  DELIVERY_OPTIONS,
  destinationOptions,
  itemOptions,
  PERIOD_OPTIONS,
  type PeriodOption,
  type RequestFilterChoices,
  STATUS_OPTIONS,
} from "@/features/requests/filterOptions";
import type {
  RequestDateRange,
  RequestPeriod,
  RequestStatusFilter,
} from "@/features/requests/requestFilters";
import { pluralize } from "@/lib/plural";

import { useRequestsScope } from "./RequestsScope";

/** O total do "Ver N": um número, ou os dois (Quadro e Lista) quando a URL não tem `visao` (SE-E23). */
export type SeeTotal = number | { board: number; list: number };

function seeText(total: number): string {
  return total === 0
    ? "Nenhuma solicitação"
    : `Ver ${pluralize(total, "solicitação", "solicitações")}`;
}

// Sem `visao` o render não sabe a largura (PD-E3): os dois rótulos vão no botão e a CSS esconde um (o `display: none`
// também o tira do nome acessível no navegador).
function seeLabel(total: SeeTotal): ReactNode {
  if (typeof total === "number") return seeText(total);
  return (
    <>
      <span className="max-md:hidden">{seeText(total.board)}</span>
      <span className="md:hidden">{seeText(total.list)}</span>
    </>
  );
}

// Período e Entregue em: o Segmented de 4 partes (rótulos curtos) e, no Intervalo, os cartões De/Até sem teto de dias.
// "Intervalo" aplica na hora a última semana (a pessoa nunca vê um campo em branco).
function PeriodSection({
  title,
  options,
  range,
  labels,
  today,
  onChange,
}: {
  title: string;
  options: readonly PeriodOption[];
  range: RequestDateRange;
  labels: { from: string; to: string };
  today: string;
  onChange: (next: RequestDateRange) => void;
}) {
  const lastWeek = addDays(today, -6);
  const segments: SegmentedOption[] = options.map((option) => ({
    id: option.value,
    name: option.label,
    label: option.short,
  }));
  return (
    <SheetSection title={title}>
      <div className="flex flex-col gap-2.5">
        <Segmented
          options={segments}
          value={range.period}
          onValueChange={(id) => {
            const period = id as RequestPeriod;
            onChange(
              period === "range"
                ? { period, from: lastWeek, to: today }
                : { period, from: null, to: null },
            );
          }}
          label={title}
          layout="equal"
          size="sm"
          focusRing="pill"
          className="w-full bg-accent"
          itemClassName="text-[13px] leading-[normal]"
        />
        {range.period === "range" && (
          <DateRangeField
            from={range.from ?? lastWeek}
            to={range.to ?? today}
            today={today}
            skin="card"
            maxDays={null}
            labels={labels}
            onRange={(from, to) => onChange({ period: "range", from, to })}
          />
        )}
      </div>
    </SheetSection>
  );
}

/**
 * Os filtros de Solicitações, num sheet só para todas as larguras (SE-E3: `width="wide"`, 640 centrado no desktop,
 * largura total no celular). Aplica na hora: cada escolha aparece antes da resposta (o escopo otimista) e vai à URL por
 * `router.replace`. "Ver N" é sempre o total que o servidor mandou, nunca o estado otimista. O estado de aberto é do
 * escopo (a pílula do desktop e o botão do celular abrem o mesmo sheet).
 */
export function RequestFiltersSheet({
  choices,
  seeTotal,
  today,
}: {
  choices: RequestFilterChoices;
  seeTotal: SeeTotal;
  today: string;
}) {
  const { filters, apply, clear, sheetOpen, setSheetOpen } = useRequestsScope();
  const count = activeRequestFilterCount(filters);

  return (
    <FilterSheet
      open={sheetOpen}
      onOpenChange={setSheetOpen}
      width="wide"
      title="Filtros"
      ariaLabel="Filtros das solicitações"
      clearLabel="Limpar"
      clearDisabled={count === 0}
      onClear={clear}
      confirmLabel={seeLabel(seeTotal)}
    >
      <SheetSection title="Status">
        <ChipGroup
          label="Status"
          size="sm"
          value={filters.status}
          options={STATUS_OPTIONS}
          onChange={(value) => apply({ status: value as RequestStatusFilter })}
        />
        <SwitchRow
          label="Só as paradas"
          icon={ClockAlert}
          checked={filters.stale}
          onCheckedChange={(stale) => apply({ stale })}
        />
      </SheetSection>

      <PeriodSection
        title="Período"
        options={PERIOD_OPTIONS}
        range={{ period: filters.period, from: filters.from, to: filters.to }}
        labels={{ from: "De", to: "Até" }}
        today={today}
        onChange={(next) =>
          apply({ period: next.period, from: next.from, to: next.to })
        }
      />

      <PeriodSection
        title="Entregue em"
        options={DELIVERY_OPTIONS}
        range={filters.delivery}
        labels={{ from: "Entregue de", to: "Entregue até" }}
        today={today}
        onChange={(next) => apply({ delivery: next })}
      />

      <SheetSection title="Destino">
        <CheckList
          size="lg"
          label="Destino"
          value={filters.destination ?? ALL_VALUE}
          options={destinationOptions(choices.destinations)}
          onChange={(value) =>
            apply({ destination: value === ALL_VALUE ? null : value })
          }
        />
      </SheetSection>

      <SheetSection title="Quem criou">
        <ChipGroup
          label="Quem criou"
          size="sm"
          value={filters.creatorId ?? ALL_VALUE}
          options={creatorOptions(choices.creators)}
          onChange={(value) =>
            apply({ creatorId: value === ALL_VALUE ? null : value })
          }
        />
      </SheetSection>

      {choices.items.length > 0 && (
        <SheetSection title="Item">
          <CheckList
            size="lg"
            label="Item"
            value={filters.itemId ?? ALL_VALUE}
            options={itemOptions(choices.items, choices.allSectors)}
            onChange={(value) =>
              apply({ itemId: value === ALL_VALUE ? null : value })
            }
          />
        </SheetSection>
      )}
    </FilterSheet>
  );
}
