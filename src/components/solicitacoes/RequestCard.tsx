"use client";

import { MessageSquare, SquareArrowOutUpRight } from "lucide-react";
import * as m from "motion/react-m";
import Link from "next/link";

import { SectorChip } from "@/components/app-shell/SectorChip";
import { UserAvatar } from "@/components/app-shell/UserAvatar";
import { buttonVariants } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { avatarTilt } from "@/features/handovers/historyPresentation";
import { formatDateBR, saoPauloParts } from "@/features/handovers/saoPaulo";
import { nextStep } from "@/features/requests/status";
import {
  commentCountLabel,
  itemCountLabel,
  requestPreview,
} from "@/features/requests/text";
import type { BoardStatus, RequestCardView } from "@/features/requests/types";
import { requestHref } from "@/features/requests/urls";
import { avatarUrl } from "@/lib/avatarUrl";
import {
  CARD_DRAG_OPACITY,
  CARD_PENDING,
  pendingTransition,
} from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { cn } from "@/lib/utils";

import { MoveStatusButton } from "./MoveStatusButton";
import { StaleBadge } from "./StaleBadge";
import type { BoardDrag } from "./useBoardDrag";

// A descrição abre o detalhe rápido (Link: a navegação no cliente é
// interceptada pelo slot @detalhe); o ↗ é um <a> comum, que abre a página
// completa (uma navegação no cliente para a mesma URL seria interceptada de novo).
// Daqui até a Task 16 a linha da Lista ainda usa `RequestHeadline` e `RequestMeta`.
export function RequestHeadline({ request }: { request: RequestCardView }) {
  return (
    <div className="flex items-start gap-2">
      <Link
        href={requestHref(request.id)}
        scroll={false}
        className="line-clamp-2 min-w-0 flex-1 break-words font-medium outline-none after:absolute after:inset-0 focus-visible:underline"
      >
        {request.description}
      </Link>
      <Tooltip>
        <TooltipTrigger
          render={(triggerProps) => (
            <a
              {...triggerProps}
              href={requestHref(request.id)}
              aria-label={`Abrir página completa de ${requestPreview(request.description)}`}
              className={cn(
                buttonVariants({ variant: "ghost", size: "icon-sm" }),
                "relative z-10 shrink-0",
              )}
            >
              <SquareArrowOutUpRight aria-hidden="true" />
            </a>
          )}
        />
        <TooltipContent>Abrir página completa</TooltipContent>
      </Tooltip>
    </div>
  );
}

export function RequestMeta({
  request,
  showSector,
}: {
  request: RequestCardView;
  showSector: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
      <span>Para {request.destinationName}</span>
      {showSector && <span>{request.sectorName}</span>}
      {request.itemCount > 0 && (
        <span>{itemCountLabel(request.itemCount)}</span>
      )}
      {request.commentCount > 0 && (
        <span className="inline-flex items-center gap-1 tabular-nums">
          <MessageSquare className="size-3" aria-hidden="true" />
          <span aria-hidden="true">{request.commentCount}</span>
          <span className="sr-only">
            {commentCountLabel(request.commentCount)}
          </span>
        </span>
      )}
      <span>
        Criada por {request.createdByName} em{" "}
        {formatDateBR(saoPauloParts(request.createdAt).date)}
      </span>
    </div>
  );
}

// O que o Quadro pendura no <li> para o cartão ser arrastado (o `cardProps` do `useBoardDrag`).
type CardDragProps = ReturnType<BoardDrag["cardProps"]>;

// Em voo vale o .55 (o cartão já mudou de coluna); arrastado, o .4.
function cardOpacity(pending: boolean, dragging: boolean): number {
  if (pending) return CARD_PENDING.opacity;
  return dragging ? CARD_DRAG_OPACITY : 1;
}

// O link esticado cobre o cartão (after:absolute, relativo ao <article>); o ↗ e o botão ficam acima (z-10).
// Os dois links levam draggable={false}: o navegador arrastaria a URL em vez do cartão.
function CardHeadline({
  request,
  grab,
}: {
  request: RequestCardView;
  grab: boolean;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Link
        href={requestHref(request.id)}
        scroll={false}
        draggable={false}
        data-slot="request-card-link"
        className={cn(
          "line-clamp-2 min-w-0 flex-1 font-heading text-[16px] leading-[1.3] font-bold [overflow-wrap:anywhere] outline-none after:absolute after:inset-0 focus-visible:underline",
          grab && "pointer-fine:cursor-grab",
        )}
      >
        {request.description}
      </Link>
      <Tooltip>
        <TooltipTrigger
          render={(triggerProps) => (
            <a
              {...triggerProps}
              href={requestHref(request.id)}
              draggable={false}
              aria-label={`Abrir página completa de ${requestPreview(request.description)}`}
              className="relative z-10 -mt-1 -mr-1.5 grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring max-md:before:absolute max-md:before:-inset-1.5"
            >
              <SquareArrowOutUpRight
                className="size-[15px]"
                aria-hidden="true"
              />
            </a>
          )}
        />
        <TooltipContent>Abrir página completa</TooltipContent>
      </Tooltip>
    </div>
  );
}

function CardMeta({
  request,
  showSector,
}: {
  request: RequestCardView;
  showSector: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] leading-[normal] text-muted-foreground">
      <span className="max-w-full truncate font-medium text-foreground">
        Para {request.destinationName}
      </span>
      {showSector && (
        <SectorChip name={request.sectorName} color={request.sectorColor} />
      )}
      {request.itemCount > 0 && (
        <span>{itemCountLabel(request.itemCount)}</span>
      )}
      {request.commentCount > 0 && (
        <span className="inline-flex items-center gap-1 tabular-nums">
          <MessageSquare className="size-[13px]" aria-hidden="true" />
          <span aria-hidden="true">{request.commentCount}</span>
          <span className="sr-only">
            {commentCountLabel(request.commentCount)}
          </span>
        </span>
      )}
    </div>
  );
}

// "Criada por **{nome}** em dd/mm/aaaa" com o avatar de 26 (pela rota; a inclinação é estável por solicitação).
function CardCreatedBy({ request }: { request: RequestCardView }) {
  return (
    <div className="flex items-center gap-2 text-[13px] leading-[normal] text-muted-foreground">
      <UserAvatar
        src={avatarUrl(request.createdById)}
        size={26}
        tilt={Number.parseFloat(avatarTilt(request.id))}
      />
      <span className="min-w-0">
        Criada por{" "}
        <span className="font-medium text-foreground">
          {request.createdByName}
        </span>{" "}
        em {formatDateBR(saoPauloParts(request.createdAt).date)}
      </span>
    </div>
  );
}

// Cartão do Quadro. O <li> é o casco do arrasto nativo (o `m.*` do Motion tem os próprios onDrag*); o cartão é
// o <article> do Motion. Em arrasto o cartão fica a .4. Em voo (movimento otimista) ele fica a .55 e encolhe
// para .98; com movimento reduzido só a opacidade muda, na hora. `initial={false}`: nada anima na carga.
export function RequestCard({
  request,
  showSector,
  onMove,
  dragProps,
  dragging = false,
}: {
  request: RequestCardView;
  showSector: boolean;
  onMove?: (to: BoardStatus) => void;
  dragProps?: CardDragProps;
  dragging?: boolean;
}) {
  const next = nextStep(request.status);
  const reduce = usePrefersReducedMotion();
  const pending = request.pending;
  return (
    <li
      {...dragProps}
      className={cn(dragProps !== undefined && "pointer-fine:cursor-grab")}
    >
      <m.article
        initial={false}
        animate={{
          opacity: cardOpacity(pending, dragging),
          scale: pending && !reduce ? CARD_PENDING.scale : 1,
        }}
        transition={pendingTransition(reduce)}
        data-pending={pending ? "" : undefined}
        className="relative flex flex-col gap-2.5 rounded-[22px] bg-card p-4 text-card-foreground shadow-card transition-shadow hover:shadow-[0_0_0_2px_var(--border)] has-[[data-slot=request-card-link]:focus-visible]:shadow-[0_0_0_2px_var(--ring)]"
      >
        <CardHeadline request={request} grab={dragProps !== undefined} />
        <CardMeta request={request} showSector={showSector} />
        <CardCreatedBy request={request} />
        {request.stale && <StaleBadge days={request.daysInStatus} size="lg" />}
        {onMove && next !== null && (
          <MoveStatusButton
            to={next}
            disabled={request.pending}
            className="relative z-10 h-10 w-fit max-w-full gap-2 pr-4 pl-3 font-heading text-[13.5px] leading-[normal] font-bold [&_svg:not([class*='size-'])]:size-[15px]"
            onClick={() => onMove(next)}
          />
        )}
      </m.article>
    </li>
  );
}
