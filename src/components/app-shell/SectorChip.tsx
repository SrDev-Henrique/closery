import { cn } from "cn";

import { SECTOR_COLOR_BG, type SectorColor } from "@/features/sectors/colors";

/**
 * Chip do setor (22px) para linhas que misturam setores, como o histórico em "Todos os setores". Nome longo
 * vira reticências dentro do chip; o texto inteiro fica no DOM.
 */
export function SectorChip({
  name,
  color,
}: {
  name: string;
  color: SectorColor;
}) {
  return (
    <span className="inline-flex h-[22px] max-w-full min-w-0 items-center gap-1.5 rounded-full bg-accent px-[9px] font-mono text-[11px] leading-[normal] font-medium text-foreground">
      <span
        aria-hidden="true"
        className={cn(
          "size-[7px] flex-none rounded-full",
          SECTOR_COLOR_BG[color],
        )}
      />
      <span className="min-w-0 truncate">{name}</span>
    </span>
  );
}
