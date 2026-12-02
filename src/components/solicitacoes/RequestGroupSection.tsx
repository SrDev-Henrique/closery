import { type DragEventHandler, type ReactNode, useId } from "react";

import { REQUEST_STATUS_LABEL } from "@/features/requests/status";
import type {
  RequestCardView,
  RequestGroupView,
} from "@/features/requests/types";

import { LoadMoreButton } from "./LoadMoreButton";
import { StatusCircle } from "./StatusCircle";

// O que o Quadro pendura na <section> para ela ser alvo do arrasto (vem do `useBoardDrag.columnProps`).
export type SectionDropProps = {
  onDragEnter?: DragEventHandler<HTMLElement>;
  onDragOver?: DragEventHandler<HTMLElement>;
  onDragLeave?: DragEventHandler<HTMLElement>;
  onDrop?: DragEventHandler<HTMLElement>;
  "data-drop"?: "valid" | "over";
};

// Seção de um status: cabeçalho (ícone, nome, total do servidor), nota, linhas
// e "Carregar mais". É o miolo que o Quadro (RequestColumn) e a Lista
// (RequestList) compartilham; cada um diz a sua `variant`, as classes da
// <section> e como desenhar uma linha (`renderRow` devolve o <li> já com key).
// `variant` vai para `data-variant`: o Quadro e a Lista divergem no visual e
// cada um restiliza a sua pelo className e por esse atributo.
// O id do título vem de useId: sem `visao` o Quadro e a Lista estão os dois no
// DOM e um id derivado do status se repetiria.
export type RequestGroupVariant = "column" | "list";

// A pele de cada variante, com as classes inteiras (o Tailwind só gera o que aparece escrito). `column` é a do
// Quadro (spec §6.4: cabeçalho de 28, total em pílula --card de 26, nota mono, vazio tracejado); `list` é a de
// hoje e a Task 16 a refaz (círculo 30, título 22). O `leading-[normal]` vem depois de todo `text-*`.
const PRESENTATION = {
  column: {
    header: "flex items-center justify-between gap-2.5 px-2 pt-1.5 pb-0.5",
    title:
      "flex min-w-0 items-center gap-2.5 font-heading text-[17px] leading-[normal] font-bold tracking-[-0.01em]",
    circle: { size: 28, neutral: "card", className: "shrink-0" },
    total:
      "h-[26px] min-w-7 flex-none rounded-full bg-card px-[9px] text-center font-mono text-[12.5px] leading-[26px] font-medium text-foreground tabular-nums",
    note: "-mt-1 pr-2 pl-[46px] font-mono text-xs leading-[normal] font-medium text-muted-foreground",
    empty:
      "rounded-[22px] border-[1.5px] border-dashed border-border px-4 py-[22px] text-center text-sm text-muted-foreground",
  },
  list: {
    header: "flex items-center justify-between gap-2",
    title: "flex items-center gap-2 text-base font-medium",
    circle: { size: 24, neutral: "accent" },
    total: "text-sm text-muted-foreground tabular-nums",
    note: "text-xs text-muted-foreground",
    empty: "text-sm text-muted-foreground",
  },
} as const;

export function RequestGroupSection({
  group,
  variant,
  moreHref,
  note,
  className,
  sectionProps,
  renderRow,
}: {
  group: RequestGroupView;
  variant: RequestGroupVariant;
  moreHref: string | null;
  note: string | null;
  className: string;
  sectionProps?: SectionDropProps;
  renderRow: (row: RequestCardView) => ReactNode;
}) {
  const headingId = useId();
  const look = PRESENTATION[variant];
  return (
    <section
      aria-labelledby={headingId}
      data-variant={variant}
      className={className}
      {...sectionProps}
    >
      <header className={look.header}>
        <h2 id={headingId} className={look.title}>
          <StatusCircle status={group.status} {...look.circle} />
          {REQUEST_STATUS_LABEL[group.status]}
        </h2>
        <span className={look.total}>
          {group.total}
          <span className="sr-only"> solicitações</span>
        </span>
      </header>
      {note && <p className={look.note}>{note}</p>}
      {group.rows.length === 0 ? (
        <p className={look.empty}>Nenhuma solicitação.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {group.rows.map((row) => renderRow(row))}
        </ul>
      )}
      {moreHref && (
        <LoadMoreButton
          variant={variant}
          href={moreHref}
          shown={group.rows.length}
          total={group.total}
        />
      )}
    </section>
  );
}
