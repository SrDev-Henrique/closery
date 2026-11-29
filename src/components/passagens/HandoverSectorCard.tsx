import { cn } from "cn";
import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { SECTOR_COLOR_BG, type SectorColor } from "@/features/sectors/colors";

import { SectorColorFade } from "./SectorColorFade";

// Cartão do setor nos quatro estados do fluxo: eyebrow mono, nome grande e o
// conteúdo de cada tela (campos no preenchimento, horário/status no resumo).
// Valores finos do protótipo: radius 32, gap 20, nome 40/32px, eyebrow mono 12px
// com tracking .06em em `on-pastel-muted` (#33302a). A cor por setor nunca é
// ciclada; a transição fica em `SectorColorFade` (só no cliente, sem piscar na
// hidratação).
type HandoverSectorCardProps = {
  color: SectorColor;
  sectorName: string;
  eyebrow?: string;
  badges?: ReactNode;
  children?: ReactNode;
  className?: string;
};

export function HandoverSectorCard({
  color,
  sectorName,
  eyebrow = "Setor",
  badges,
  children,
  className,
}: HandoverSectorCardProps) {
  return (
    <Card
      variant="feature"
      className={cn(
        "relative isolate flex flex-col gap-5 text-on-pastel",
        SECTOR_COLOR_BG[color],
        className,
      )}
    >
      <SectorColorFade color={color} />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="font-mono text-[12px] leading-none font-medium tracking-[0.06em] uppercase text-on-pastel-muted">
            {eyebrow}
          </span>
          <span className="font-heading text-[40px] leading-none font-black tracking-[-0.03em] max-md:text-[32px]">
            {sectorName}
          </span>
        </div>
        {badges ? <div className="flex flex-wrap gap-1.5">{badges}</div> : null}
      </div>
      {children}
    </Card>
  );
}
