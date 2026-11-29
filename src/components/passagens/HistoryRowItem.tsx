import { cn } from "cn";
import { ArrowRight, ChevronRight } from "lucide-react";
import Link from "next/link";

import { UserAvatar } from "@/components/app-shell/UserAvatar";
import { HandoverStatusBadge } from "@/components/passagens/HandoverStatusBadge";
import { SectorChip } from "@/components/passagens/SectorChip";
import type { HistoryRow } from "@/features/handovers/history";
import { avatarTilt } from "@/features/handovers/historyPresentation";
import { formatDateBR, formatTimeBR } from "@/features/handovers/saoPaulo";
import { handoverHref, newHandoverHref } from "@/features/handovers/urls";
import { avatarDataUri } from "@/lib/avatar";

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
          <span
            aria-hidden="true"
            className="size-11 flex-none rounded-[15px] border-2 border-dashed border-muted-foreground/60"
          />
        ) : (
          <UserAvatar src={avatarDataUri(seed)} size={44} tilt={tilt} />
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-heading text-[17px] leading-[normal] font-bold">
              {row.shiftName}
            </span>
            <span className="font-mono text-[12px] text-muted-foreground">
              {row.shiftStartsAt}–{row.shiftEndsAt}
            </span>
            {showSector && (
              <SectorChip name={row.sectorName} color={row.sectorColor} />
            )}
          </div>
          <p className="text-[13.5px] text-muted-foreground">{detail}</p>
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
            "ml-auto inline-flex h-10 max-md:h-11 items-center justify-center gap-1.5 rounded-full px-4 font-heading text-[14px] font-bold whitespace-nowrap",
            "outline-none transition-[filter] hover:brightness-110 focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-ring/50",
            primary
              ? "bg-primary text-primary-foreground"
              : "bg-accent text-foreground",
          )}
        >
          {action.label}
          {primary ? (
            <ArrowRight aria-hidden="true" className="size-3.5" />
          ) : (
            <ChevronRight aria-hidden="true" className="size-3.5" />
          )}
        </Link>
      )}
    </li>
  );
}
