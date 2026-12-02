import { Check } from "lucide-react";
import { useId } from "react";

import { DashedTile } from "@/components/app-shell/DashedTile";
import type { ProgressRow } from "@/features/handovers/handoverProgress";

// "Antes de entregar": o guia do rail do rascunho (nada é obrigatório). Linhas de 44px com borda de
// 1px entre elas (`box-content`: o protótipo mede 44 na primeira e 45 nas outras); o indicador de 22px
// é o `primary` com o check quando a linha está feita (PD-E7) ou o tracejado redondo. O estado também
// está no texto do valor ("1 de 2", "Preenchido", "Vazio"), então o indicador é só decorativo.
export function HandoverChecklist({ rows }: { rows: readonly ProgressRow[] }) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-4.5 rounded-[28px] bg-card p-6"
    >
      <h2
        id={headingId}
        className="font-heading text-[18px] leading-[normal] font-bold"
      >
        Antes de entregar
      </h2>
      <ul className="flex flex-col">
        {rows.map((row) => (
          <li
            key={row.key}
            data-done={row.done}
            className="box-content flex min-h-11 items-center gap-3 border-t border-border first:border-t-0"
          >
            {row.done ? (
              <span
                aria-hidden="true"
                className="grid size-[22px] flex-none place-items-center rounded-full bg-primary text-primary-foreground"
              >
                <Check className="size-3" strokeWidth={3} />
              </span>
            ) : (
              <DashedTile size={22} radius="full" />
            )}
            <span className="flex-1 text-[15px] leading-[normal] font-medium">
              {row.label}
            </span>
            <span className="font-mono text-[12px] leading-[normal] font-medium whitespace-nowrap text-muted-foreground">
              {row.value}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
