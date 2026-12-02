import { useId } from "react";

import {
  changesTitle,
  type HandoverChangeRow,
} from "@/features/handovers/handoverChanges";

const EMPTY_HELP =
  "Altere os valores ao lado. O servidor registra só o que mudou.";

// Cartão "N campos alterados" do rail da Corrigir com motivo (README §4). Só desenha o que
// `handoverChanges` calcula; sem estado.
export function CorrectionChangesCard({
  rows,
}: {
  rows: readonly HandoverChangeRow[];
}) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-3 rounded-[28px] bg-card p-6"
    >
      <h2
        id={headingId}
        className="font-heading text-[18px] leading-[normal] font-bold"
      >
        {changesTitle(rows.length)}
      </h2>
      {rows.length === 0 ? (
        <p className="text-[14px] leading-[normal] text-muted-foreground">
          {EMPTY_HELP}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((row) => (
            <li
              key={row.key}
              className="flex justify-between gap-2.5 text-[14px] leading-[normal]"
            >
              <span className="min-w-0 truncate">{row.label}</span>
              <span className="flex-none font-mono text-[12px] leading-[normal] font-medium text-muted-foreground tabular-nums">
                {row.detail}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
