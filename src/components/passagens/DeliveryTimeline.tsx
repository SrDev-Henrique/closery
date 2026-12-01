import { cn } from "cn";
import { Clock } from "lucide-react";
import type { ReactNode } from "react";

import { DashedTile } from "@/components/app-shell/DashedTile";
import { TimelineStep } from "@/components/app-shell/TimelineStep";
import { UserAvatar } from "@/components/app-shell/UserAvatar";
import { formatDateAtTimeBR } from "@/features/handovers/saoPaulo";

// Quem aparece na linha do tempo: o nome sempre; o avatar só quando a pessoa tem id (a
// rota `/api/avatar/v1/<id>`, PD-E1). Id nulo nunca vira semente vazia: sem `avatarSrc`, o
// marcador é um tile neutro.
export type TimelinePerson = { name: string; avatarSrc: string | null };

// Inclinação por posição (T18): −4° quem entregou, +3° quem recebeu.
const DELIVERED_TILT = -4;
const CONFIRMED_TILT = 3;

const LABEL_CLASS =
  "font-mono text-[11px] leading-none font-medium tracking-[0.06em] uppercase text-muted-foreground";
const TEXT_CLASS = "text-[15px] leading-[1.4] break-words";

function PersonMarker({
  person,
  tilt,
}: {
  person: TimelinePerson | null;
  tilt: number;
}) {
  if (person?.avatarSrc) {
    return <UserAvatar src={person.avatarSrc} size={40} tilt={tilt} />;
  }
  return (
    <span
      aria-hidden="true"
      data-slot="timeline-marker-fallback"
      className="block size-10 flex-none rounded-[14px] bg-accent"
    />
  );
}

function StepText({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-[3px] pt-0.5">
      {children}
    </div>
  );
}

// O rail "Entrega" do resumo (spec §6.3): dois passos, "Entregue" e "Recebimento". Sem recebimento,
// o segundo passo é o tile tracejado com o relógio e "Aguardando recebimento.". Servidor.
export function DeliveryTimeline({
  deliveredBy,
  deliveredAt,
  confirmedBy,
  confirmedAt,
  confirmationNote,
}: {
  deliveredBy: TimelinePerson;
  deliveredAt: Date;
  confirmedBy: TimelinePerson | null;
  confirmedAt: Date | null;
  confirmationNote: string | null;
}) {
  return (
    <ol className="flex flex-col">
      <TimelineStep
        className="gap-3 pb-[18px]"
        marker={<PersonMarker person={deliveredBy} tilt={DELIVERED_TILT} />}
      >
        <StepText>
          <span className={LABEL_CLASS}>Entregue</span>
          <span className={TEXT_CLASS}>
            {`Entregue por ${deliveredBy.name} em ${formatDateAtTimeBR(deliveredAt)}.`}
          </span>
        </StepText>
      </TimelineStep>
      <TimelineStep
        last
        className="gap-3"
        marker={
          confirmedAt === null ? (
            <DashedTile
              size={40}
              radius={14}
              className="grid place-items-center text-muted-foreground"
            >
              <Clock aria-hidden="true" strokeWidth={2.4} className="size-4" />
            </DashedTile>
          ) : (
            <PersonMarker person={confirmedBy} tilt={CONFIRMED_TILT} />
          )
        }
      >
        <StepText>
          <span className={LABEL_CLASS}>Recebimento</span>
          {confirmedAt === null ? (
            <span className={cn(TEXT_CLASS, "text-muted-foreground")}>
              Aguardando recebimento.
            </span>
          ) : (
            <span className={TEXT_CLASS}>
              {`Recebido por ${confirmedBy?.name ?? "—"} em ${formatDateAtTimeBR(confirmedAt)}.`}
            </span>
          )}
          {confirmedAt !== null && confirmationNote ? (
            <span className="mt-1.5 rounded-[16px] bg-accent px-3.5 py-2.5 text-[14px] leading-[1.45] break-words whitespace-pre-wrap">
              {`Observação do recebimento: ${confirmationNote}`}
            </span>
          ) : null}
        </StepText>
      </TimelineStep>
    </ol>
  );
}
