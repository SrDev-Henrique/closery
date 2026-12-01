import { cn } from "cn";
import { ArrowRight, ChevronRight } from "lucide-react";
import Link from "next/link";

import { DashedTile } from "@/components/app-shell/DashedTile";
import { SectorChip } from "@/components/app-shell/SectorChip";
import { UserAvatar } from "@/components/app-shell/UserAvatar";
import { HandoverStatusBadge } from "@/components/passagens/HandoverStatusBadge";
import type { HistoryRow } from "@/features/handovers/history";
import { avatarTilt } from "@/features/handovers/historyPresentation";
import { formatDateBR, formatTimeBR } from "@/features/handovers/saoPaulo";
import { handoverHref, newHandoverHref } from "@/features/handovers/urls";
import { avatarUrl } from "@/lib/avatarUrl";

// Uma linha da lista agrupada por dia. `sectorParam` é o que o admin está vendo
// no `?setor=` (id ou "todos"); o operador passa `null`. A ação de entregar usa
// sempre o setor da linha, nunca o valor "todos".
export function HistoryRowItem({
  row,
  showSector,
  sectorParam,
  minDate,
}: {
  row: HistoryRow;
  showSector: boolean;
  sectorParam: string | null;
  minDate: string;
}) {
  const date = formatDateBR(row.operationalDate);
  const seed = row.deliveredById ?? row.draftSavedById;
  const tilt = Number.parseFloat(avatarTilt(row.key));
  const detail =
    row.deliveredByName !== null && row.deliveredAt !== null
      ? `Entregue por ${row.deliveredByName} às ${formatTimeBR(row.deliveredAt)}`
      : row.hasDraft &&
          row.draftSavedByName !== null &&
          row.draftSavedAt !== null
        ? `Rascunho salvo às ${formatTimeBR(row.draftSavedAt)} por ${row.draftSavedByName}`
        : "Ninguém entregou este turno";

  let action: { href: string; label: string; ariaLabel: string } | null;
  if (row.handoverId !== null) {
    action = {
      href: handoverHref(row.handoverId),
      label: "Abrir",
      ariaLabel: `Abrir passagem de ${row.shiftName} em ${date}`,
    };
  } else if (row.operationalDate < minDate) {
    action = null;
  } else {
    const label = row.hasDraft ? "Continuar passagem" : "Entregar turno";
    action = {
      href: newHandoverHref(
        {
          sectorId: row.sectorId,
          shiftId: row.shiftId,
          operationalDate: row.operationalDate,
        },
        sectorParam === null ? undefined : row.sectorId,
      ),
      label,
      ariaLabel: `${label} de ${row.shiftName} em ${date}`,
    };
  }

  const primary = row.handoverId === null;

  return (
    <li className="mx-3.5 flex flex-wrap items-center gap-x-3.5 gap-y-2.5 border-t border-border py-3.5 first:border-t-0">
      <div className="flex min-w-0 flex-1 basis-[260px] items-center gap-3.5">
        {seed === null ? (
          <DashedTile size={44} tilt={tilt} />
        ) : (
          <UserAvatar src={avatarUrl(seed)} size={44} tilt={tilt} />
        )}
        <div className="flex min-w-0 flex-col gap-[3px]">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="min-w-0 font-heading text-[17px] leading-[normal] font-bold break-words">
              {row.shiftName}
            </span>
            <span className="font-mono text-[12px] leading-[normal] font-medium text-muted-foreground">
              {row.shiftStartsAt}–{row.shiftEndsAt}
            </span>
            {showSector && (
              <SectorChip name={row.sectorName} color={row.sectorColor} />
            )}
          </div>
          <p className="text-[13.5px] leading-[normal] text-muted-foreground">
            {detail}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <HandoverStatusBadge
          situation={row.situation}
          confirmedByName={row.confirmedByName}
          corrected={row.corrected}
        />
      </div>

      {action !== null && (
        <Link
          href={action.href}
          aria-label={action.ariaLabel}
          className={cn(
            "ml-auto inline-flex h-10 items-center justify-center rounded-full font-heading text-[14px] leading-[normal] font-bold whitespace-nowrap max-md:h-11",
            "outline-none focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-ring/50",
            primary
              ? "gap-2 bg-primary px-4 text-primary-foreground transition-colors hover:bg-primary/90 motion-reduce:transition-none"
              : "gap-1.5 bg-accent pr-3.5 pl-4 text-foreground transition-[filter] hover:brightness-[1.12] motion-reduce:transition-none",
          )}
        >
          {action.label}
          {primary ? (
            <ArrowRight aria-hidden="true" className="size-[15px]" />
          ) : (
            <ChevronRight aria-hidden="true" className="size-[15px]" />
          )}
        </Link>
      )}
    </li>
  );
}
