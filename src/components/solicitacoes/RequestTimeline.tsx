import { TimelineStep } from "@/components/app-shell/TimelineStep";
import { formatDateAtTimeBR } from "@/features/handovers/saoPaulo";
import { timelineSentence } from "@/features/requests/timeline";
import type { RequestTimelineEntry } from "@/features/requests/types";
import { formatDateTimeBR } from "@/lib/dateTime";
import { cn } from "@/lib/utils";

import { StatusCircle } from "./StatusCircle";

// A pele de cada tamanho vem da prop `layout` (SF-E1), nunca de CSS por contêiner. Classes sempre
// inteiras no texto, para o Tailwind enxergá-las. Valores do protótipo (medidas.md §8): a página tem o
// círculo de 30, a frase 15/600 com line-height 1,35 e o motivo num bloco `--accent` (raio 14, padding
// 10 12, 14px, 1,45) com 6 de margem; o preview tem o círculo de 28, a frase 14,5/600 e o motivo como
// texto simples com 4 de margem. O `leading` vai depois do `text-*`.
const SKIN = {
  page: {
    circle: 30,
    spacing: "request",
    sentence: "text-[15px] leading-[1.35]",
    reason:
      "mt-1.5 rounded-[14px] bg-accent px-3 py-2.5 text-sm leading-[1.45] text-muted-foreground",
  },
  sheet: {
    circle: 28,
    spacing: "request-sheet",
    sentence: "text-[14.5px] leading-[normal]",
    reason: "mt-1 text-sm leading-[normal] text-muted-foreground",
  },
} as const;

// Linha do tempo: mais antigo primeiro. O ícone é o do status de destino; o
// motivo do cancelamento aparece junto do "cancelou", num nó só (o E2E procura
// "Motivo: {texto}"). O último passo não tem linha, mas mantém o respiro.
export function RequestTimeline({
  entries,
  layout,
}: {
  entries: readonly RequestTimelineEntry[];
  layout: "page" | "sheet";
}) {
  const skin = SKIN[layout];
  return (
    <ol className="flex flex-col">
      {entries.map((entry, index) => (
        <TimelineStep
          key={entry.id}
          spacing={skin.spacing}
          last={index === entries.length - 1}
          marker={
            <StatusCircle
              status={entry.to}
              size={skin.circle}
              neutral="accent"
            />
          }
        >
          <div className="flex flex-col gap-[3px]">
            <p className={cn("font-semibold break-words", skin.sentence)}>
              {timelineSentence(entry)}
            </p>
            <time
              dateTime={entry.at.toISOString()}
              className="font-mono text-xs leading-[normal] font-medium text-muted-foreground tabular-nums"
            >
              {layout === "page"
                ? formatDateAtTimeBR(entry.at)
                : formatDateTimeBR(entry.at)}
            </time>
            {entry.reason !== null && (
              <p className={cn("break-words whitespace-pre-wrap", skin.reason)}>
                Motivo: {entry.reason}
              </p>
            )}
          </div>
        </TimelineStep>
      ))}
    </ol>
  );
}
