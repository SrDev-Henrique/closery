import { cn } from "cn";
import type { ReactNode } from "react";

/**
 * Tile tracejado que ocupa o lugar do avatar quando não há pessoa (uma
 * passagem que ninguém entregou). Decorativo: o texto ao lado diz o que
 * aconteceu. Tamanho, inclinação e raio são geometria, não token, e vão no
 * `style` (o raio de hoje, 15px, fica na classe; `"full"` é redondo, como o
 * indicador de 22px do checklist). Raio negativo ou não finito cai no padrão.
 */
export function DashedTile({
  size,
  tilt,
  radius,
  className,
  children,
}: {
  size: number;
  tilt?: number;
  radius?: number | "full";
  className?: string;
  children?: ReactNode;
}) {
  const round = radius === "full";
  const custom =
    typeof radius === "number" && Number.isFinite(radius) && radius >= 0
      ? radius
      : null;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex-none border-2 border-dashed border-muted-foreground/60",
        round ? "rounded-full" : custom === null && "rounded-[15px]",
        className,
      )}
      style={{
        width: size,
        height: size,
        ...(custom !== null ? { borderRadius: custom } : undefined),
        ...(tilt ? { transform: `rotate(${tilt}deg)` } : undefined),
      }}
    >
      {children}
    </span>
  );
}
