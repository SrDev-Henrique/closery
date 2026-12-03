import { SquareArrowOutUpRight } from "lucide-react";

import { ReadOnlySectorNotice } from "@/components/passagens/ReadOnlySectorNotice";
import { buttonVariants } from "@/components/ui/button";
import { SheetTitle } from "@/components/ui/sheet";
import {
  COMMENTS_MAX_LIMIT,
  COMMENTS_PAGE_SIZE,
} from "@/features/requests/limits";
import type { RequestDetailView } from "@/features/requests/types";
import { requestHref } from "@/features/requests/urls";
import { cn } from "@/lib/utils";

import { RequestComments } from "./RequestComments";
import { RequestData } from "./RequestData";
import { RequestItems } from "./RequestItems";
import { RequestSheetStatus } from "./RequestSheetStatus";
import { RequestStatusActions } from "./RequestStatusActions";
import { RequestStatusBadge } from "./RequestStatusBadge";
import { RequestTimeline } from "./RequestTimeline";
import { StaleBadge } from "./StaleBadge";

// `h3` do preview (README #4 §8): Satoshi 700 19, -0.01em. `leading-[normal]` depois do `text-*`.
const SECTION_TITLE =
  "font-heading text-[19px] leading-[normal] font-bold tracking-[-0.01em]";

// O corpo do preview (RequestDetail variant="sheet"). Devolve um fragmento: os filhos entram direto
// no corpo do RequestSheet, que dá o gap de 28 entre as seções. Os selos vão à barra fixa pelo
// `RequestSheetStatus`. Cada filho recebe a pele por `layout="sheet"` (SF-E1), nunca por CSS de
// contêiner.
export function RequestSheetDetail({
  detail,
  admin,
}: {
  detail: RequestDetailView;
  admin: boolean;
}) {
  const { capabilities } = detail;
  const title = `Solicitação para ${detail.destinationName}`;
  // Sempre um <a>: a página completa abre por navegação de documento (a interceptação não pega de novo).
  const earlierHref =
    detail.comments.hasEarlier && detail.comments.limit < COMMENTS_MAX_LIMIT
      ? requestHref(detail.id, {
          comments: detail.comments.limit + COMMENTS_PAGE_SIZE,
          anchor: "comentarios",
        })
      : null;

  return (
    <>
      <RequestSheetStatus>
        <RequestStatusBadge
          status={detail.status}
          size="xl"
          className="pl-[9px] pr-3"
        />
        {detail.stale && (
          <StaleBadge
            days={detail.daysInStatus}
            size="xl"
            className="pl-[9px] pr-3"
          />
        )}
      </RequestSheetStatus>

      <header className="flex flex-col gap-3">
        <SheetTitle className="text-[30px] leading-[1.05] font-black tracking-[-0.03em] text-pretty break-words">
          {title}
        </SheetTitle>
        <p className="text-[16px] leading-[1.5] whitespace-pre-wrap text-pretty break-words">
          {detail.description}
        </p>
        <a
          href={requestHref(detail.id)}
          className={cn(
            buttonVariants({ variant: "accent", size: "pill-sm" }),
            "h-10 w-fit gap-2 px-4 max-md:h-11",
          )}
        >
          <SquareArrowOutUpRight aria-hidden="true" className="size-[15px]" />
          Abrir página completa
        </a>
      </header>

      {!detail.sectorActive && <ReadOnlySectorNotice />}

      <RequestData detail={detail} showSector={admin} layout="sheet" />

      <RequestItems items={detail.items} layout="sheet" />

      {capabilities.canMove && (
        <section className="flex flex-col gap-3">
          <h3 className={SECTION_TITLE}>Mudar status</h3>
          <RequestStatusActions
            requestId={detail.id}
            status={detail.status}
            description={detail.description}
            canCancel={capabilities.canCancel}
            layout="sheet"
          />
        </section>
      )}

      <section className="flex flex-col gap-3.5">
        <h3 className={SECTION_TITLE}>Linha do tempo</h3>
        <RequestTimeline entries={detail.timeline} layout="sheet" />
      </section>

      <RequestComments
        requestId={detail.id}
        comments={detail.comments}
        canComment={capabilities.canComment}
        earlierHref={earlierHref}
        layout="sheet"
      />
    </>
  );
}
