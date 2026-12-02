import { notFound } from "next/navigation";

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

import { RequestComments } from "./RequestComments";
import { RequestData } from "./RequestData";
import { PanelSection, RequestDetailBody } from "./RequestDetailBody";
import { RequestItems } from "./RequestItems";
import { RequestPageHeader } from "./RequestPageHeader";
import { RequestSheetDetail } from "./RequestSheetDetail";
import { RequestStatusActions } from "./RequestStatusActions";
import { RequestTimeline } from "./RequestTimeline";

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

  // O preview tem o próprio corpo (barra, cabeçalho de 30, blocos de 44): não divide ramos com a página.
  if (variant === "sheet") {
    return <RequestSheetDetail detail={detail} admin={isAdmin(actor)} />;
  }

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
                layout="page"
              />
            </PanelSection>
          ) : null
        }
        data={<RequestData detail={detail} showSector={admin} layout="page" />}
        items={<RequestItems items={detail.items} layout="page" />}
        timeline={
          <PanelSection
            id="request-timeline-title"
            title="Linha do tempo"
            className="gap-4"
          >
            <RequestTimeline entries={detail.timeline} layout="page" />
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
