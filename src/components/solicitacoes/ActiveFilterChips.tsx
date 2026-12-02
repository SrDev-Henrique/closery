"use client";

import { X } from "lucide-react";

import { PressButton } from "@/components/motion/PressButton";
import { activeRequestFilters } from "@/features/requests/activeFilters";
import type { RequestFilterChoices } from "@/features/requests/filterOptions";

import { useRequestsScope } from "./RequestsScope";

/**
 * As pílulas dos filtros ativos (spec §6.2, SE-E9): uma por filtro diferente do padrão, na ordem de
 * `activeRequestFilters`, cada uma com o rótulo em mono maiúsculo, o valor que a pessoa reconhece e um X.
 * Clicar remove só aquele filtro (`apply(reset)`: o escopo volta à primeira página e mantém a visão, o
 * setor e a busca). Devolve os botões soltos, sem invólucro: o pai é a linha `flex-wrap` da barra (gap
 * 10) e decide mostrar só de 860 para cima. A busca não é um filtro aqui (SO-D2). Sem animação de
 * entrada: nada anima na carga, e a pílula que sai some junto com o otimista.
 */
export function ActiveFilterChips({
  choices,
}: {
  choices: RequestFilterChoices;
}) {
  const { filters, apply } = useRequestsScope();
  const chips = activeRequestFilters(filters, choices);
  if (chips.length === 0) return null;
  return (
    <>
      {chips.map((chip) => (
        <PressButton
          key={chip.key}
          type="button"
          data-slot="active-filter-chip"
          data-filter={chip.key}
          aria-label={chip.ariaLabel}
          onClick={() => apply(chip.reset)}
          className="inline-flex h-11 max-w-[300px] items-center gap-2 rounded-full border-0 bg-card pr-3 pl-4 whitespace-nowrap text-foreground outline-none transition-colors hover:bg-accent focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex-none font-mono text-[11px] leading-[normal] font-medium tracking-[0.06em] text-muted-foreground uppercase">
            {chip.label}
          </span>
          <span className="min-w-0 truncate font-heading text-sm leading-[normal] font-bold">
            {chip.value}
          </span>
          <X
            aria-hidden="true"
            strokeWidth={2.6}
            className="size-[13px] flex-none"
          />
        </PressButton>
      ))}
    </>
  );
}
