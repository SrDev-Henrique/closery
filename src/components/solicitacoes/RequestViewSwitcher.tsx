"use client";

import { List, SquareKanban, Table2 } from "lucide-react";

import { Segmented, type SegmentedOption } from "@/components/ui/segmented";
import type {
  RequestFilters,
  RequestView,
} from "@/features/requests/requestFilters";
import { cn } from "@/lib/utils";

import { useRequestsScope } from "./RequestsScope";

const VIEWS = [
  { view: "board", label: "Quadro", icon: SquareKanban },
  { view: "list", label: "Lista", icon: List },
  { view: "table", label: "Tabela", icon: Table2 },
] as const;

/**
 * A visão que o seletor marca. O filtro otimista do escopo manda (a escolha aparece na hora); sem `visao` na URL vale o
 * `current` que a tela mandou para esta instância. Status = Cancelada fora da Tabela mostra a Lista (o Quadro não tem
 * coluna de canceladas), no servidor e aqui.
 */
function shownView(filters: RequestFilters, current: RequestView): RequestView {
  if (filters.view === "table") return "table";
  if (filters.status === "cancelled") return "list";
  return filters.view ?? current;
}

/**
 * Seletor de visão: o `Segmented` em modo link (SE-E4), 390×48 no desktop e largura total no celular, com a nota mono
 * da visão à direita (só no desktop). Clique simples navega pelo escopo (`showView`, `router.push` com a escolha
 * otimista); com Ctrl, Meta, Shift, Alt ou botão do meio o link segue sozinho. Sem `visao` na URL a tela renderiza
 * este seletor duas vezes (um por largura, só CSS, pela classe do invólucro) para o `aria-current` dizer a verdade.
 */
export function RequestViewSwitcher({
  current,
  hrefs,
  note,
  className,
}: {
  current: RequestView;
  hrefs: Readonly<Record<RequestView, string>>;
  note: string | null;
  className?: string;
}) {
  const { filters, showView } = useRequestsScope();
  const options: SegmentedOption[] = VIEWS.map(({ view, label, icon }) => ({
    id: view,
    name: label,
    label,
    icon,
    href: hrefs[view],
  }));
  return (
    <div
      data-slot="request-view-switcher"
      className={cn(
        "flex flex-wrap items-center justify-between gap-3",
        className,
      )}
    >
      <Segmented
        mode="link"
        options={options}
        value={shownView(filters, current)}
        onValueChange={(id) => showView(id as RequestView)}
        label="Visão"
        layout="equal"
        className="w-[390px] max-md:w-full"
        itemClassName="gap-2 text-sm leading-[normal]"
      />
      {note !== null && (
        <span className="font-mono text-[13px] leading-[normal] font-medium text-muted-foreground max-md:hidden">
          {note}
        </span>
      )}
    </div>
  );
}
