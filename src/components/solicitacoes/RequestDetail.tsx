import { SquareArrowOutUpRight } from "lucide-react";
import { notFound } from "next/navigation";

import { ReadOnlySectorNotice } from "@/components/passagens/ReadOnlySectorNotice";
import { buttonVariants } from "@/components/ui/button";
import { SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { db } from "@/db";
import { idSchema } from "@/features/admin/schemas";
import { isAdmin } from "@/features/authz/authz";
import { getRequestDetail } from "@/features/requests/detail";
import {
  COMMENTS_MAX_LIMIT,
  COMMENTS_PAGE_SIZE,
} from "@/features/requests/limits";
import { requestHref, requestsHref } from "@/features/requests/urls";
import { requireUser } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

import { RequestComments } from "./RequestComments";
import { RequestData } from "./RequestData";
import { PanelSection, RequestDetailBody } from "./RequestDetailBody";
import { RequestItems } from "./RequestItems";
import { RequestPageHeader } from "./RequestPageHeader";
import { RequestStatusActions } from "./RequestStatusActions";
import { RequestStatusBadge } from "./RequestStatusBadge";
import { RequestTimeline } from "./RequestTimeline";
import { StaleBadge } from "./StaleBadge";

type RequestDetailProps = {
  id: string;
  variant: "page" | "sheet";
  commentsLimit: number;
};

// Mesmo componente servidor na página completa e no Sheet (rota interceptada).
export async function RequestDetail({
  id,
  variant,
  commentsLimit,
}: RequestDetailProps) {
  const actor = await requireUser();
  const result = idSchema.safeParse(id).success
    ? await getRequestDetail(db, actor, { id, commentsLimit }, new Date())
    : null;

  if (result === null || !result.ok) {
    // No Sheet o estado fica dentro dele: um notFound() no slot derrubaria a tela.
    if (variant === "page") notFound();
    return (
      <div className="flex flex-col gap-1">
        <SheetTitle>Solicitação não encontrada.</SheetTitle>
        <SheetDescription>Ela não existe ou é de outro setor.</SheetDescription>
      </div>
    );
  }

  const { detail } = result;
  const { capabilities } = detail;
  const admin = isAdmin(actor);
  const title = `Solicitação para ${detail.destinationName}`;
  const earlierHref =
    detail.comments.hasEarlier && detail.comments.limit < COMMENTS_MAX_LIMIT
      ? requestHref(detail.id, {
          comments: detail.comments.limit + COMMENTS_PAGE_SIZE,
          anchor: "comentarios",
        })
      : null;

  if (variant === "page") {
    return (
      <div className="flex flex-col">
        <RequestPageHeader
          backHref={requestsHref(admin ? detail.sectorId : null)}
          status={detail.status}
          stale={detail.stale}
          daysInStatus={detail.daysInStatus}
          title={title}
          description={detail.description}
          readOnly={!detail.sectorActive}
        />
        <RequestDetailBody
          actions={
            capabilities.canMove ? (
              <PanelSection id="request-actions-title" title="Mudar status">
                <RequestStatusActions
                  requestId={detail.id}
                  status={detail.status}
                  description={detail.description}
                  canCancel={capabilities.canCancel}
                  layout={variant}
                />
              </PanelSection>
            ) : null
          }
          data={
            <RequestData detail={detail} showSector={admin} layout="page" />
          }
          items={<RequestItems items={detail.items} layout="page" />}
          timeline={
            <PanelSection
              id="request-timeline-title"
              title="Linha do tempo"
              className="gap-4"
            >
              <RequestTimeline entries={detail.timeline} layout={variant} />
            </PanelSection>
          }
          comments={
            <RequestComments
              requestId={detail.id}
              comments={detail.comments}
              canComment={capabilities.canComment}
              earlierHref={earlierHref}
              layout="page"
            />
          }
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <SheetTitle className="text-xl font-semibold tracking-tight">
          {title}
        </SheetTitle>
        <p className="text-sm whitespace-pre-wrap">{detail.description}</p>
        <a
          href={requestHref(detail.id)}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "w-fit",
          )}
        >
          <SquareArrowOutUpRight aria-hidden="true" />
          Abrir página completa
        </a>
      </header>

      {!detail.sectorActive && <ReadOnlySectorNotice />}

      {/* Provisório até a Task 17: o status vai para a barra do topo do Sheet. */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">Status</span>
        <RequestStatusBadge status={detail.status} />
        {detail.stale && <StaleBadge days={detail.daysInStatus} />}
      </div>

      <RequestData detail={detail} showSector={admin} layout="sheet" />

      <RequestItems items={detail.items} layout="sheet" />

      {capabilities.canMove && (
        <section className="flex flex-col gap-2">
          <h3 className="text-base font-medium">Mudar status</h3>
          <RequestStatusActions
            requestId={detail.id}
            status={detail.status}
            description={detail.description}
            canCancel={capabilities.canCancel}
            layout={variant}
          />
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h3 className="text-base font-medium">Linha do tempo</h3>
        <RequestTimeline entries={detail.timeline} layout={variant} />
      </section>

      <RequestComments
        requestId={detail.id}
        comments={detail.comments}
        canComment={capabilities.canComment}
        earlierHref={earlierHref}
        layout="sheet"
      />
    </div>
  );
}
