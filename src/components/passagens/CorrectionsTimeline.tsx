import {
  correctionFieldLabel,
  displayCorrectionValue,
} from "@/features/handovers/diff";
import type { SummaryCorrection } from "@/features/handovers/summary";
import { formatDateTimeBR } from "@/lib/dateTime";

// Linha do tempo (dado ordenado no tempo não é tabela): uma entrada por campo.
export function CorrectionsTimeline({
  corrections,
}: {
  corrections: readonly SummaryCorrection[];
}) {
  if (corrections.length === 0) return null;

  return (
    <ol className="flex flex-col">
      {corrections.map((correction, index) => (
        <li key={correction.id} className="flex gap-3.5 pb-4 last:pb-0">
          <div className="relative flex w-9 flex-none justify-center">
            {index < corrections.length - 1 && (
              <span className="absolute top-10 -bottom-1 w-0.5 rounded-sm bg-border" />
            )}
            <span className="size-9 rounded-[12px] bg-frame p-0.5">
              <span className="block size-full rounded-[10px] bg-surface2" />
            </span>
          </div>
          <div className="flex min-w-0 flex-col gap-1 pt-0.5">
            <span className="font-heading text-[16px] leading-[1.3] font-bold">
              {correctionFieldLabel(correction.field, correction.itemName)}
            </span>
            <span className="text-[15px] leading-[1.4] whitespace-pre-wrap">
              {`${displayCorrectionValue(correction.oldValue)} → ${displayCorrectionValue(correction.newValue)}`}
            </span>
            <span className="text-[14px] text-muted-foreground">
              {`Motivo: ${correction.reason}`}
            </span>
            <span className="font-mono text-[12px] text-muted-foreground">
              {`${correction.correctedByName} · ${formatDateTimeBR(correction.correctedAt)}`}
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}
