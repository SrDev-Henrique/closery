import { cn } from "cn";

import { SECTOR_COLOR_BG, type SectorColor } from "@/features/sectors/colors";

/** Chip pequeno do setor na linha do histórico, só em "Todos os setores". */
export function SectorChip({
  name,
  color,
}: {
  name: string;
  color: SectorColor;
}) {
  return (
    <span className="inline-flex h-[22px] items-center gap-1.5 rounded-full bg-accent px-2.5 font-mono text-[11px] font-medium whitespace-nowrap">
      <span
        aria-hidden="true"
        className={cn(
          "size-[7px] flex-none rounded-full",
          SECTOR_COLOR_BG[color],
        )}
      />
      {name}
    </span>
  );
}
