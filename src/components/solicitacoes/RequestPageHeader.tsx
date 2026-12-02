import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { ReadOnlySectorNotice } from "@/components/passagens/ReadOnlySectorNotice";
import { buttonVariants } from "@/components/ui/button";
import { statusAgeLabel } from "@/features/requests/stale";
import type { RequestStatus } from "@/lib/requestStatuses";
import { cn } from "@/lib/utils";

import { RequestStatusBadge } from "./RequestStatusBadge";
import { StaleBadge } from "./StaleBadge";

// Cabeçalho da página /solicitacoes/[id] (handoff #5 §1, SF-E2). Local de propósito: o
// `PageHero` (C, D) não tem o espaço entre o voltar e o `h1` nem o voltar de 44 com
// `ArrowLeft`, e mudar a peça medida mexeria em quatro telas. Servidor: só `Link` e peças
// sem estado.
//
// Voltar: pílula de 44 (`pill-sm`), padding 0 18 0 12, `--card` com hover `--accent`.
// O `h1` (SF-E3) é 60 com a área útil de 900 ou mais, 48 abaixo disso e 36 no celular,
// tudo por CSS (`@container/main` e `max-md:`), nunca por largura lida em JS: o mesmo
// padrão do `PageHero` (o `md:` evita que o 48 vença o 36 no celular). Altura de linha 1
// e `-0.035em`. O bloco (status, `h1`, descrição) é de 880 no máximo.
const BACK_CLASS = cn(
  buttonVariants({ variant: "surface", size: "pill-sm" }),
  "w-fit gap-2 pl-3",
);

const TITLE_CLASS =
  "font-heading text-[60px] leading-none font-black tracking-[-0.035em] text-balance break-words max-md:text-[36px] md:@max-[900px]/main:text-[48px]";

const DESCRIPTION_CLASS =
  "text-[18px] leading-[1.55] break-words whitespace-pre-wrap text-pretty max-md:text-[16.5px]";

export function RequestPageHeader({
  backHref,
  status,
  stale,
  daysInStatus,
  title,
  description,
  readOnly,
}: {
  backHref: string;
  status: RequestStatus;
  stale: boolean;
  daysInStatus: number;
  title: string;
  description: string;
  readOnly: boolean;
}) {
  return (
    <header
      data-slot="request-page-header"
      className="flex flex-col gap-[18px] pt-5 pb-9 max-md:pt-2 max-md:pb-6"
    >
      <Link href={backHref} className={BACK_CLASS}>
        <ArrowLeft aria-hidden="true" />
        Ver todas as solicitações
      </Link>
      <div className="flex max-w-[880px] flex-col gap-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <RequestStatusBadge status={status} size="2xl" />
          {stale && <StaleBadge days={daysInStatus} size="2xl" />}
          <span className="ml-1 font-mono text-[13px] leading-[normal] font-medium text-muted-foreground">
            {statusAgeLabel(daysInStatus)}
          </span>
        </div>
        <h1 className={TITLE_CLASS}>{title}</h1>
        <p className={DESCRIPTION_CLASS}>{description}</p>
      </div>
      {readOnly && (
        <div className="max-w-[880px]">
          <ReadOnlySectorNotice />
        </div>
      )}
    </header>
  );
}
