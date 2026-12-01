import { ArrowRight } from "lucide-react";

import { TimelineStep } from "@/components/app-shell/TimelineStep";
import { UserAvatar } from "@/components/app-shell/UserAvatar";
import {
  correctionFieldLabel,
  displayCorrectionValue,
} from "@/features/handovers/diff";
import type { SummaryCorrection } from "@/features/handovers/summary";
import { formatDateTimeBR } from "@/lib/dateTime";

// A correção como a tela a desenha: o `avatarSrc` (a rota `/api/avatar/v1/<id>` de quem
// corrigiu, PD-E1) é montado por quem usa; sem ele o marcador é a moldura neutra.
export type TimelineCorrection = SummaryCorrection & {
  avatarSrc?: string | null;
};

// Inclinação por posição (T18): −3° nas correções.
const CORRECTION_TILT = -3;

function Marker({ src }: { src: string | null | undefined }) {
  if (src) return <UserAvatar src={src} size={36} tilt={CORRECTION_TILT} />;
  return (
    <span
      aria-hidden="true"
      data-slot="timeline-marker-fallback"
      className="block size-9 flex-none rounded-[12px] bg-frame p-0.5"
    >
      <span className="block size-full rounded-[10px] bg-accent" />
    </span>
  );
}

// Linha do tempo (dado ordenado no tempo não é tabela): uma entrada por campo. O valor antigo
// vem riscado, a seta e o novo em peso 600; o texto de várias linhas mantém as quebras.
export function CorrectionsTimeline({
  corrections,
}: {
  corrections: readonly TimelineCorrection[];
}) {
  if (corrections.length === 0) return null;

  return (
    <ol className="flex flex-col">
      {corrections.map((correction, index) => (
        <TimelineStep
          key={correction.id}
          marker={<Marker src={correction.avatarSrc} />}
          last={index === corrections.length - 1}
          className={
            index === corrections.length - 1 ? "gap-3.5" : "gap-3.5 pb-4"
          }
        >
          <div className="flex min-w-0 flex-col gap-1 pt-0.5">
            <span className="font-heading text-[16px] leading-[1.3] font-bold">
              {correctionFieldLabel(correction.field, correction.itemName)}
            </span>
            <span className="flex flex-wrap items-center gap-2 text-[15px] leading-[1.4]">
              <del className="min-w-0 break-words whitespace-pre-wrap text-muted-foreground line-through">
                {displayCorrectionValue(correction.oldValue)}
              </del>
              <ArrowRight
                aria-hidden="true"
                strokeWidth={2.4}
                className="size-3.5 flex-none text-muted-foreground"
              />
              <ins className="min-w-0 font-semibold break-words whitespace-pre-wrap no-underline">
                {displayCorrectionValue(correction.newValue)}
              </ins>
            </span>
            <span className="text-[14px] leading-[normal] text-muted-foreground">
              {`Motivo: ${correction.reason}`}
            </span>
            <span className="font-mono text-[12px] leading-[normal] text-muted-foreground">
              {`${correction.correctedByName} · ${formatDateTimeBR(correction.correctedAt)}`}
            </span>
          </div>
        </TimelineStep>
      ))}
    </ol>
  );
}
