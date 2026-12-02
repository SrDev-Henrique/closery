"use client";

import { CLOSED_WINDOW_DAYS } from "@/features/requests/limits";
import { BOARD_STATUSES } from "@/features/requests/status";
import type { BoardStatus, RequestGroup } from "@/features/requests/types";

import { RequestColumn } from "./RequestColumn";
import { useBoardDrag } from "./useBoardDrag";
import { useRequestMove } from "./useRequestMove";

// O trilho do Quadro (spec §6.4, SE-E11), tudo em CSS: o servidor não sabe a largura da tela, então nada aqui
// usa matchMedia nem mede em JS (a hidratação divergiria). Grade em coluna com snap horizontal e sem barra;
// colunas de 340, `minmax(0,1fr)` quando a ÁREA ÚTIL (o `@container/main`, que inclui o padding) tem 1020 ou
// mais, e 86% no celular (a próxima coluna aparece na borda); gap de 14 (10 no celular). `--pad` é o padding
// do layout (40, 16 no celular): a sangria até a borda é `margin-inline` negativa com o mesmo `padding` e o
// `scroll-padding` iguais. O trilho cresce até 1480 por margem negativa local: a largura do conteúdo é
// min(1240, área útil) - 2·pad, o trilho quer min(1480, área útil), e a margem é a metade da diferença
// (com área útil até 1240 dá exatamente -pad). As três colunas sempre lado a lado e montadas. `relative` faz do
// trilho o bloco de contenção dos filhos absolutos (o `sr-only` do total): sem ele escapam do recorte do
// overflow e alargam a página; a rolagem é só do trilho.
const RAIL_CLASS = [
  "relative grid grid-flow-col items-start gap-3.5 max-md:gap-2.5",
  "auto-cols-[340px] max-md:auto-cols-[86%] @min-[1020px]/main:auto-cols-[minmax(0,1fr)]",
  "snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
  "[--pad:40px] max-md:[--pad:16px] px-(--pad) scroll-px-(--pad) pb-1",
  "mx-[calc((min(1240px,100cqw)_-_2*var(--pad)_-_min(1480px,100cqw))/2)]",
].join(" ");

export function RequestBoard({
  groups,
  moreHrefs,
  showSector,
  closedWindow,
}: {
  groups: Readonly<Record<BoardStatus, RequestGroup>>;
  moreHrefs: Readonly<Record<BoardStatus, string | null>>;
  showSector: boolean;
  closedWindow: boolean;
}) {
  const view = useRequestMove(groups);
  // Arrastar é só um atalho (WCAG 2.5.7): soltar chama o mesmo `move` do botão "Mover para…".
  const drag = useBoardDrag((request, to) => view.move(request, to));

  return (
    <div data-slot="request-board" className={RAIL_CLASS}>
      {BOARD_STATUSES.map((status) => (
        <RequestColumn
          key={status}
          group={view.groups[status]}
          moreHref={moreHrefs[status]}
          showSector={showSector}
          note={
            status === "delivered" && closedWindow
              ? `Últimos ${CLOSED_WINDOW_DAYS} dias`
              : null
          }
          onMove={view.move}
          drag={drag}
        />
      ))}
    </div>
  );
}
