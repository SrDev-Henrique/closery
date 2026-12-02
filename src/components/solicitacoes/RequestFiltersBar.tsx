"use client";

import { FiltersButton } from "@/components/filters/FiltersButton";
import { activeRequestFilterCount } from "@/features/requests/activeFilters";
import type { RequestFilterChoices } from "@/features/requests/filterOptions";

import { ActiveFilterChips } from "./ActiveFilterChips";
import { RequestSearch } from "./RequestSearch";
import { ClearRequestFiltersButton, useRequestsScope } from "./RequestsScope";

/**
 * A barra de busca e filtros (README §2): a busca sempre visível e, no desktop, a pílula "Filtros" (abre o sheet), as
 * pílulas dos filtros ativos (removíveis uma a uma) e "Limpar filtros" (com filtro ou busca). No celular só a busca: o
 * botão de filtros mora no cabeçalho (`RequestFiltersMobileButton`). O contador não conta a busca (SO-D2) e é o do
 * filtro otimista, o que a pessoa acabou de escolher.
 */
export function RequestFiltersBar({
  choices,
}: {
  choices: RequestFilterChoices;
}) {
  const { filters, setSheetOpen } = useRequestsScope();
  const count = activeRequestFilterCount(filters);
  const anyFilter = count > 0 || filters.search !== "";

  return (
    <fieldset
      aria-label="Busca e filtros"
      className="m-0 flex min-w-0 flex-wrap items-center gap-2.5 border-0 p-0"
    >
      <RequestSearch />
      <div className="contents max-md:hidden">
        <FiltersButton
          variant="pill"
          count={count}
          onClick={() => setSheetOpen(true)}
        />
        <ActiveFilterChips choices={choices} />
        {anyFilter && <ClearRequestFiltersButton variant="text" />}
      </div>
    </fieldset>
  );
}

/**
 * O botão de filtros do celular (círculo de 48, selo da contagem): vai na `action` do `PageHero`, ao lado de "Nova
 * solicitação", e só existe abaixo de 860 (`md:hidden`). Abre o mesmo sheet da pílula do desktop.
 */
export function RequestFiltersMobileButton() {
  const { filters, setSheetOpen } = useRequestsScope();
  return (
    <div className="md:hidden">
      <FiltersButton
        variant="circle"
        count={activeRequestFilterCount(filters)}
        onClick={() => setSheetOpen(true)}
      />
    </div>
  );
}
