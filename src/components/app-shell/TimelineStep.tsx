import { cn } from "cn";
import type { ReactNode } from "react";

/**
 * Um passo de linha do tempo (`<li>`; quem usa envolve em `<ol>`): o marcador (avatar ou `DashedTile`) à
 * esquerda, a linha vertical de 2px em `--border` descendo do marcador até o próximo passo e o conteúdo à
 * direita. O último passo (`last`) não tem linha nem respiro embaixo. A linha é decorativa (`aria-hidden`).
 *
 * Medidas do protótipo: gap marcador-texto 14 (correções) ou 12 (entrega: `className="gap-3"`), respiro
 * embaixo 16 (entrega: `pb-[18px]`), a linha começa 4px abaixo do marcador e termina 4px abaixo do
 * conteúdo, o texto desce 2px do topo do marcador.
 */
export function TimelineStep({
  marker,
  children,
  last = false,
  className,
}: {
  marker: ReactNode;
  children: ReactNode;
  last?: boolean;
  className?: string;
}) {
  return (
    <li
      data-slot="timeline-step"
      className={cn("flex gap-3.5", last ? "pb-0" : "pb-4", className)}
    >
      <div className="flex flex-none flex-col items-center">
        {marker}
        {!last && (
          <span
            aria-hidden="true"
            data-slot="timeline-line"
            className="mt-1 -mb-1 w-0.5 flex-1 rounded-sm bg-border"
          />
        )}
      </div>
      <div className="min-w-0 flex-1 pt-0.5">{children}</div>
    </li>
  );
}
