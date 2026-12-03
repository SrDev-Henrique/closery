import { Clipboard } from "lucide-react";
import Link from "next/link";

import { UserAvatar } from "@/components/app-shell/UserAvatar";
import {
  formatDateAtTimeBR,
  formatDateBR,
} from "@/features/handovers/saoPaulo";
import { handoverHref } from "@/features/handovers/urls";
import { destinationLabel } from "@/features/requests/text";
import type { RequestDetailView } from "@/features/requests/types";
import { SECTOR_COLOR_BG } from "@/features/sectors/colors";
import { avatarTilt } from "@/lib/avatarTilt";
import { avatarUrl } from "@/lib/avatarUrl";
import { cn } from "@/lib/utils";

// Dados da solicitação nas duas peles (SF-E10). Servidor, sem estado. O setor só
// aparece para quem tem `showSector` (o admin); o status saiu daqui: vive no
// cabeçalho da página e na barra do preview.
const TERM =
  "font-mono text-[11px] leading-[normal] font-medium tracking-[0.06em] text-muted-foreground uppercase";

function originText(origin: NonNullable<RequestDetailView["origin"]>): string {
  return `Criada na passagem de ${origin.shiftName} de ${formatDateBR(origin.operationalDate)}`;
}

export function RequestData({
  detail,
  showSector,
  layout,
}: {
  detail: RequestDetailView;
  showSector: boolean;
  layout: "page" | "sheet";
}) {
  const destination = destinationLabel(
    detail.destinationName,
    detail.destinationIsOther,
  );
  const createdAt = formatDateAtTimeBR(detail.createdAt);
  const avatar = avatarUrl(detail.createdById);

  if (layout === "sheet") {
    return (
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-3 rounded-[24px] bg-accent px-5 py-[18px] text-[14.5px] leading-[normal]">
        {showSector && (
          <>
            <dt className={TERM}>Setor</dt>
            <dd className="flex min-w-0 items-center gap-2 break-words">
              <span
                aria-hidden="true"
                className={cn(
                  "size-2 flex-none rounded-full",
                  SECTOR_COLOR_BG[detail.sectorColor],
                )}
              />
              {detail.sectorName}
            </dd>
          </>
        )}
        <dt className={TERM}>Destino</dt>
        <dd className="min-w-0 break-words">{destination}</dd>
        <dt className={TERM}>Criada por</dt>
        <dd className="flex min-w-0 items-center gap-2.5">
          <UserAvatar
            src={avatar}
            size={30}
            tilt={Number.parseFloat(avatarTilt(detail.id))}
          />
          <span className="min-w-0 break-words">
            {detail.createdByName} em {createdAt}
          </span>
        </dd>
        {detail.origin && (
          <>
            <dt className={TERM}>Origem</dt>
            <dd className="min-w-0">
              <Link
                href={handoverHref(detail.origin.handoverId)}
                className="underline decoration-muted-foreground underline-offset-4 max-md:inline-flex max-md:min-h-11 max-md:items-center"
              >
                {originText(detail.origin)}
              </Link>
            </dd>
          </>
        )}
      </dl>
    );
  }

  return (
    <section aria-labelledby="request-data-title">
      <h2 id="request-data-title" className="sr-only">
        Dados
      </h2>
      <dl className="flex flex-col gap-4">
        {showSector && (
          <div className="flex flex-col gap-1.5">
            <dt className={TERM}>Setor</dt>
            <dd className="flex min-w-0 items-center gap-2 text-[15.5px] leading-[normal] break-words">
              <span
                aria-hidden="true"
                className={cn(
                  "size-[9px] flex-none rounded-full",
                  SECTOR_COLOR_BG[detail.sectorColor],
                )}
              />
              {detail.sectorName}
            </dd>
          </div>
        )}
        <div className="flex flex-col gap-1.5">
          <dt className={TERM}>Destino</dt>
          <dd className="min-w-0 text-[15.5px] leading-[normal] break-words">
            {destination}
          </dd>
        </div>
        <div className="flex flex-col gap-2">
          <dt className={TERM}>Criada por</dt>
          <dd className="flex min-w-0 items-center gap-3">
            <UserAvatar src={avatar} size={40} tilt={-3} />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="font-heading text-[15.5px] leading-[normal] font-bold break-words">
                {detail.createdByName}
              </span>
              <span className="font-mono text-[12.5px] leading-[normal] font-medium text-muted-foreground">
                {createdAt}
              </span>
            </span>
          </dd>
        </div>
        {detail.origin && (
          <div className="flex flex-col gap-1.5">
            <dt className={TERM}>Origem</dt>
            <dd>
              <Link
                href={handoverHref(detail.origin.handoverId)}
                className="inline-flex max-w-full items-center gap-2.5 rounded-[18px] bg-accent py-2.5 pr-3.5 pl-3 text-[14.5px] leading-[1.35] hover:brightness-[1.08] max-md:min-h-11"
              >
                <Clipboard
                  aria-hidden="true"
                  strokeWidth={2.2}
                  className="size-4 flex-none"
                />
                <span className="min-w-0 break-words">
                  {originText(detail.origin)}
                </span>
              </Link>
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}
