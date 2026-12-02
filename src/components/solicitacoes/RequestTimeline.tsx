import { timelineSentence } from "@/features/requests/timeline";
import type { RequestTimelineEntry } from "@/features/requests/types";
import { formatDateTimeBR } from "@/lib/dateTime";

import { StatusCircle } from "./StatusCircle";

// Linha do tempo: mais antigo primeiro. O ícone é o do status de destino; o
// motivo do cancelamento aparece junto do "cancelou".
export function RequestTimeline({
  entries,
}: {
  entries: readonly RequestTimelineEntry[];
}) {
  return (
    <ol className="flex flex-col gap-3">
      {entries.map((entry) => (
        <li key={entry.id} className="flex items-start gap-3">
          <StatusCircle status={entry.to} className="mt-0.5 shrink-0" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="text-sm font-medium">{timelineSentence(entry)}</p>
            <time
              dateTime={entry.at.toISOString()}
              className="text-xs text-muted-foreground tabular-nums"
            >
              {formatDateTimeBR(entry.at)}
            </time>
            {entry.reason !== null && (
              <p className="text-sm whitespace-pre-wrap text-muted-foreground">
                Motivo: {entry.reason}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
