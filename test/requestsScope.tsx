import type { ReactNode } from "react";

import { RequestsScope } from "@/components/solicitacoes/RequestsScope";
import type { RequestFilters } from "@/features/requests/requestFilters";

// O mesmo `createNavigationHold`/`NavigationHolder` de Passagens: a navegação do Next mantém a transição
// pendente até o servidor responder, e o teste simula isso por um filho que suspende.
export { createNavigationHold, NavigationHolder } from "./historyScope";

/** O `RequestsScope` com o `extras` que a tela monta: o setor só quando há. */
export function RequestsScopeFor({
  filters,
  sectorParam = null,
  children,
}: {
  filters: RequestFilters;
  sectorParam?: string | null;
  children: ReactNode;
}) {
  return (
    <RequestsScope
      filters={filters}
      extras={sectorParam === null ? {} : { sector: sectorParam }}
    >
      {children}
    </RequestsScope>
  );
}
