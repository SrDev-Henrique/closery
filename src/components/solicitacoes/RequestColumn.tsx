import { isBoardStatus } from "@/features/requests/status";
import type {
  BoardStatus,
  RequestGroupView,
  RequestListItem,
} from "@/features/requests/types";
import { cn } from "@/lib/utils";

import { RequestCard } from "./RequestCard";
import { RequestGroupSection } from "./RequestGroupSection";
import { REQUEST_STATUS_STYLE } from "./statusStyle";
import type { BoardDrag } from "./useBoardDrag";

// Coluna do Quadro: a seção do status (RequestGroupSection, pele `column`) sobre o fundo --column, com um
// cartão por linha (o RequestCard já é o <li>). Encaixa no snap do trilho pelo início. Com `drag` (o do
// `RequestBoard`) a coluna é alvo do arrasto: `data-drop="valid"` desenha o contorno de 2px em --border e
// `data-drop="over"` pinta o fundo e o contorno na cor do status (`dropClass`); a transição é de CSS, só de
// fundo e sombra (o Motion é dos cartões).
export function RequestColumn({
  group,
  moreHref,
  showSector,
  note,
  onMove,
  drag,
  className,
}: {
  group: RequestGroupView;
  moreHref: string | null;
  showSector: boolean;
  note: string | null;
  onMove: (request: RequestListItem, to: BoardStatus) => void;
  drag?: BoardDrag;
  className?: string;
}) {
  const dropProps =
    drag !== undefined && isBoardStatus(group.status)
      ? drag.columnProps(group.status)
      : undefined;
  return (
    <RequestGroupSection
      group={group}
      variant="column"
      moreHref={moreHref}
      note={note}
      sectionProps={dropProps}
      className={cn(
        "flex min-w-0 snap-start flex-col gap-2.5 rounded-[30px] bg-column p-2.5 transition-[background-color,box-shadow] motion-reduce:transition-none data-[drop=valid]:shadow-[inset_0_0_0_2px_var(--border)]",
        REQUEST_STATUS_STYLE[group.status].dropClass,
        className,
      )}
      renderRow={(row) => (
        <RequestCard
          key={row.id}
          request={row}
          showSector={showSector}
          onMove={(to) => onMove(row, to)}
          dragProps={
            drag !== undefined && !row.pending ? drag.cardProps(row) : undefined
          }
          dragging={drag !== undefined && drag.draggingId === row.id}
        />
      )}
    />
  );
}
