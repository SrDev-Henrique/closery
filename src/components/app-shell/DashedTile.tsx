import { cn } from "cn";
import type { ReactNode } from "react";

/**
 * Tile tracejado que ocupa o lugar do avatar quando não há pessoa (uma
 * passagem que ninguém entregou). Decorativo: o texto ao lado diz o que
 * aconteceu. Tamanho e inclinação são geometria, não token, e vão no `style`.
 */
export function DashedTile({
  size,
  tilt,
  className,
  children,
}: {
  size: number;
  tilt?: number;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex-none rounded-[15px] border-2 border-dashed border-muted-foreground/60",
        className,
      )}
      style={{
        width: size,
        height: size,
        ...(tilt ? { transform: `rotate(${tilt}deg)` } : undefined),
      }}
    >
      {children}
    </span>
  );
}
