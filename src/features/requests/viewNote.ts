import { CLOSED_WINDOW_DAYS } from "./limits";
import type { RequestView } from "./requestFilters";

/**
 * A nota mono à direita do seletor de visão (README §4, spec §6.3). Quadro: o convite ao arrasto, sempre que a visão
 * mostrada é o Quadro (inclusive vazio). Lista: a janela das encerradas, só quando ela vale (`closedWindowApplies`).
 * Tabela: a ordem. `null` = sem nota.
 */
export function viewNote(
  view: RequestView,
  closedWindow: boolean,
): string | null {
  switch (view) {
    case "board":
      return "Arraste um cartão para outra coluna para mudar o status";
    case "table":
      return "Todas as datas, da mais recente à mais antiga";
    case "list":
      return closedWindow
        ? `Abertas + encerradas nos últimos ${CLOSED_WINDOW_DAYS} dias`
        : null;
  }
}
