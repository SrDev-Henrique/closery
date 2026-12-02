import type { ReactNode } from "react";

import { REQUEST_STATUS_LABEL } from "@/features/requests/status";
import type {
  RequestCardView,
  RequestGroupView,
} from "@/features/requests/types";

import { LoadMoreButton } from "./LoadMoreButton";
import { StatusCircle } from "./StatusCircle";

// O ramo `list` do RequestGroupSection (README §6): cabeçalho com o círculo de 30, o nome (Satoshi 900/22), o total
// em mono e a nota à direita; as linhas num cartão de raio 28; o grupo vazio num bloco tracejado; "Carregar mais"
// à esquerda. O id do título vem de fora (useId do RequestGroupSection): sem `visao` o Quadro e a Lista estão os dois
// no DOM. Sem hooks e sem "use client": roda dentro do componente de cliente que o chama.
export function RequestListGroup({
  headingId,
  group,
  moreHref,
  note,
  className,
  renderRow,
}: {
  headingId: string;
  group: RequestGroupView;
  moreHref: string | null;
  note: string | null;
  className: string;
  renderRow: (row: RequestCardView) => ReactNode;
}) {
  return (
    <section
      aria-labelledby={headingId}
      data-variant="list"
      className={className}
    >
      <header className="flex items-center gap-3 px-1">
        <StatusCircle status={group.status} size={30} neutral="card" />
        <h2
          id={headingId}
          className="min-w-0 font-heading text-[22px] leading-[normal] font-black tracking-[-0.02em]"
        >
          {REQUEST_STATUS_LABEL[group.status]}
        </h2>
        <span className="font-mono text-[13px] leading-[normal] font-medium text-muted-foreground tabular-nums">
          {group.total}
          <span className="sr-only"> solicitações</span>
        </span>
        {note && (
          <span className="ml-auto font-mono text-xs leading-[normal] font-medium whitespace-nowrap text-muted-foreground">
            {note}
          </span>
        )}
      </header>
      {group.rows.length === 0 ? (
        <p className="rounded-[24px] border-[1.5px] border-dashed border-border px-5 py-[18px] text-sm leading-[normal] text-muted-foreground">
          Nenhuma solicitação.
        </p>
      ) : (
        <ul className="flex flex-col rounded-[28px] bg-card p-1.5">
          {group.rows.map((row) => renderRow(row))}
        </ul>
      )}
      {moreHref && (
        <LoadMoreButton
          href={moreHref}
          shown={group.rows.length}
          total={group.total}
          variant="list"
        />
      )}
    </section>
  );
}
