import { PencilLine } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { formatDateBR } from "@/features/handovers/saoPaulo";
import { CORRECTED_LABEL, situationLabel } from "@/features/handovers/status";
import type { HandoverSummary } from "@/features/handovers/summary";

import { HandoverSectorCard } from "./HandoverSectorCard";
import {
  HandoverStatusBlock,
  type HandoverStatusTone,
} from "./HandoverStatusBlock";

// Cartão do setor do resumo (spec §6.3): o setor e, à direita, o selo "Corrigida"; o turno, o
// horário grande e a data; e o bloco de status. Servidor. O horário é o do turno de HOJE (T17,
// P34: a passagem não guarda o horário do dia em que foi feita).
const SITUATION_TONE = {
  awaiting: "pending",
  confirmed: "confirmed",
  unconfirmed: "unconfirmed",
} as const satisfies Record<
  NonNullable<HandoverSummary["situation"]>,
  HandoverStatusTone
>;

// 56px; 44px no celular. `tabular-nums`: os dígitos não mudam de largura entre turnos.
const TIME_CLASS =
  "font-heading text-[56px] leading-none font-black tracking-[-0.035em] tabular-nums max-md:text-[44px]";

export function HandoverSummaryCard({ summary }: { summary: HandoverSummary }) {
  const { situation } = summary;
  return (
    <HandoverSectorCard
      color={summary.sectorColor}
      sectorName={summary.sectorName}
      className="md:py-7"
      badges={
        summary.corrected ? (
          <Badge variant="on-pastel" size="xl">
            <PencilLine aria-hidden="true" />
            {CORRECTED_LABEL}
          </Badge>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-1.5">
        <span className="font-heading text-xl leading-[normal] font-bold break-words">
          {summary.shiftName}
        </span>
        <span className={TIME_CLASS}>
          {`${summary.shiftStartsAt}–${summary.shiftEndsAt}`}
        </span>
        <span className="mt-1 font-mono text-sm leading-[normal] font-medium text-on-pastel-muted">
          {formatDateBR(summary.ref.operationalDate)}
        </span>
      </div>
      {situation ? (
        <HandoverStatusBlock tone={SITUATION_TONE[situation]}>
          {situationLabel(situation, summary.confirmedByName)}
        </HandoverStatusBlock>
      ) : null}
    </HandoverSectorCard>
  );
}
