import type {
  BoardStatus,
  RequestGroupView,
  RequestListItem,
} from "@/features/requests/types";
import { cn } from "@/lib/utils";

import { RequestCard } from "./RequestCard";
import { RequestGroupSection } from "./RequestGroupSection";

// Coluna do Quadro: a seção do status (RequestGroupSection, pele `column`) sobre o fundo --column, com um
// cartão por linha (o RequestCard já é o <li>). Encaixa no snap do trilho pelo início.
export function RequestColumn({
  group,
  moreHref,
  showSector,
  note,
  onMove,
  className,
}: {
  group: RequestGroupView;
  moreHref: string | null;
  showSector: boolean;
  note: string | null;
  onMove: (request: RequestListItem, to: BoardStatus) => void;
  className?: string;
}) {
  return (
    <RequestGroupSection
      group={group}
      variant="column"
      moreHref={moreHref}
      note={note}
      className={cn(
        "flex min-w-0 snap-start flex-col gap-2.5 rounded-[30px] bg-column p-2.5",
        className,
      )}
      renderRow={(row) => (
        <RequestCard
          key={row.id}
          request={row}
          showSector={showSector}
          onMove={(to) => onMove(row, to)}
        />
      )}
    />
  );
}
