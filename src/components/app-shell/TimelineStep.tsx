import { cn } from "cn";
import type { ReactNode } from "react";

/**
 * O respiro do passo. `default` é o da D (Entrega e Correções da Passagem de turno): `pb-4` no
 * `<li>`, a linha entra 4px no respiro (`-mb-1`) e o texto desce 2px. `request` e `request-sheet` são
 * da Solicitação (SF-E25): o respiro mora no conteúdo, o `<li>` fica sem padding e a coluna do
 * marcador estica até o fim do passo; a linha tem 4px de margem em cima e embaixo e um mínimo.
 */
export type TimelineStepSpacing = "default" | "request" | "request-sheet";

// Mapa de classes inteiras (o Tailwind só lê o que está escrito por inteiro no código).
const SPACING: Record<
  TimelineStepSpacing,
  { item: string; line: string; content: string }
> = {
  default: {
    item: "pb-4",
    line: "mt-1 -mb-1 w-0.5 flex-1 rounded-sm bg-border",
    content: "min-w-0 flex-1 pt-0.5",
  },
  request: {
    item: "pb-0",
    line: "my-1 min-h-3.5 w-0.5 flex-1 rounded-sm bg-border",
    content: "min-w-0 flex-1 pt-1 pb-5",
  },
  "request-sheet": {
    item: "pb-0",
    line: "my-1 min-h-3 w-0.5 flex-1 rounded-sm bg-border",
    content: "min-w-0 flex-1 pt-[3px] pb-[18px]",
  },
};

/**
 * Um passo de linha do tempo (`<li>`; quem usa envolve em `<ol>`): o marcador (avatar ou `DashedTile`) à
 * esquerda, a linha vertical de 2px em `--border` descendo do marcador até o próximo passo e o conteúdo à
 * direita. O último passo (`last`) não tem linha; no padrão também não tem respiro embaixo, e em
 * `request` e `request-sheet` mantém o padding do conteúdo. A linha é decorativa (`aria-hidden`).
 *
 * Medidas do protótipo (`spacing="default"`): gap marcador-texto 14 (correções) ou 12 (entrega:
 * `className="gap-3"`), respiro embaixo 16 (entrega: `pb-[18px]`), a linha começa 4px abaixo do marcador
 * e termina 4px abaixo do conteúdo, o texto desce 2px do topo do marcador. `request` (a página da
 * Solicitação, círculo de 30): texto com padding 4/0/20, linha com 4px de margem e mínimo de 14.
 * `request-sheet` (o preview, círculo de 28): texto 3/0/18, mínimo de 12. Os dois guardam gap 14.
 */
export function TimelineStep({
  marker,
  children,
  last = false,
  spacing = "default",
  className,
}: {
  marker: ReactNode;
  children: ReactNode;
  last?: boolean;
  spacing?: TimelineStepSpacing;
  className?: string;
}) {
  const classes = SPACING[spacing];
  return (
    <li
      data-slot="timeline-step"
      className={cn("flex gap-3.5", last ? "pb-0" : classes.item, className)}
    >
      <div className="flex flex-none flex-col items-center">
        {marker}
        {!last && (
          <span
            aria-hidden="true"
            data-slot="timeline-line"
            className={classes.line}
          />
        )}
      </div>
      <div className={classes.content}>{children}</div>
    </li>
  );
}
