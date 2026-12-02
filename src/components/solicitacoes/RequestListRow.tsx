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
import { CARD_PENDING, pendingTransition } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { cn } from "@/lib/utils";

import { MoveStatusButton } from "./MoveStatusButton";
import { StaleBadge } from "./StaleBadge";

// A linha com o movimento em voo fica a .55 (README §6): o token CARD_PENDING da Task 14.

// Linha da Lista (padrão no celular, e o caminho de teclado e de toque do mover: arrastar só existe no Quadro).
// O link da descrição estica pela linha (after:absolute, a <li> é `relative`); o ↗ e o botão ficam acima (z-10).
// Os dois links levam `draggable={false}`: nada aqui arrasta a URL. A cor, o foco e o hover do botão são do
// `MoveStatusButton`; a linha só diz a altura (42; 44 no celular).
export function RequestListRow({
  request,
  showSector,
  onMove,
}: {
  request: RequestCardView;
  showSector: boolean;
  onMove?: (to: BoardStatus) => void;
}) {
  const reduce = usePrefersReducedMotion();
  const next = nextStep(request.status);
  return (
    <m.li
      data-slot="request-list-row"
      data-pending={request.pending ? "" : undefined}
      initial={false}
      animate={{ opacity: request.pending ? CARD_PENDING.opacity : 1 }}
      transition={pendingTransition(reduce)}
      className="relative mx-3.5 border-t border-border first:border-t-0"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
        <div className="flex min-w-0 flex-1 basis-[340px] items-start gap-3.5">
          <UserAvatar
            src={avatarUrl(request.createdById)}
            size={44}
            tilt={Number.parseFloat(avatarTilt(request.id))}
          />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex items-start gap-2">
              <Link
                href={requestHref(request.id)}
                scroll={false}
                draggable={false}
                className="line-clamp-2 min-w-0 flex-1 font-heading text-[16.5px] leading-[1.3] font-bold break-words outline-none after:absolute after:inset-0 after:rounded-[18px] focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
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
                      className={cn(
                        buttonVariants({ variant: "ghost", size: "icon-sm" }),
                        "relative z-10 -mt-[5px] size-8 shrink-0 text-muted-foreground max-md:-mt-1.5 max-md:size-11",
                      )}
                    >
                      <SquareArrowOutUpRight
                        aria-hidden="true"
                        className="size-[15px]"
                      />
                    </a>
                  )}
                />
                <TooltipContent>Abrir página completa</TooltipContent>
              </Tooltip>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px] leading-[normal] text-muted-foreground">
              <span className="min-w-0 font-medium break-words text-foreground">
                Para {request.destinationName}
              </span>
              {showSector && (
                <SectorChip
                  name={request.sectorName}
                  color={request.sectorColor}
                />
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
              <span>
                Criada por {request.createdByName} em{" "}
                {formatDateBR(saoPauloParts(request.createdAt).date)}
              </span>
            </div>
            {request.stale && (
              <div className="flex pt-0.5">
                <StaleBadge
                  days={request.daysInStatus}
                  size="lg"
                  className="pl-[9px]"
                />
              </div>
            )}
          </div>
        </div>
        {onMove && next !== null && (
          <MoveStatusButton
            to={next}
            disabled={request.pending}
            className="relative z-10 h-[42px] max-w-full shrink-0 gap-2 border-0 pr-4 pl-3 font-heading text-[14px] leading-[normal] font-bold max-md:h-11 [&_svg:not([class*='size-'])]:size-[15px]"
            onClick={() => onMove(next)}
          />
        )}
      </div>
    </m.li>
  );
}
