import { cn } from "cn";
import type * as React from "react";

import {
  SURFACE_FIELD_TONE,
  type SurfaceFieldTone,
} from "@/components/ui/surface-field";

const DEFAULT_TEXTAREA =
  "flex field-sizing-content min-h-16 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40";

// `surface` (handoff #3, PD-E12): raio 20, padding 14/16, 16px/24 em toda largura, alça de redimensionar
// (`resize-y`) e a altura de `rows` (sem `field-sizing-content`, que a faria crescer com o texto).
// O `leading-6` vem depois do `text-base` (o twMerge descarta o `leading` que vem antes de um `text-*`).
// O mínimo de cada uso (120, 96 ou 84) vai no `className` de quem usa.
const SURFACE_TEXTAREA =
  "flex w-full min-w-0 resize-y rounded-[20px] border-0 px-4 py-3.5 text-base leading-6 outline-none disabled:cursor-not-allowed disabled:opacity-50";

type TextareaProps = React.ComponentProps<"textarea"> &
  (
    | { variant?: "default"; tone?: never }
    | { variant: "surface"; tone?: SurfaceFieldTone }
  );

function Textarea({
  className,
  variant = "default",
  tone = "accent",
  ...props
}: TextareaProps) {
  return (
    <textarea
      data-slot="textarea"
      data-variant={variant}
      data-tone={variant === "surface" ? tone : undefined}
      className={cn(
        variant === "surface"
          ? `${SURFACE_TEXTAREA} ${SURFACE_FIELD_TONE[tone]}`
          : DEFAULT_TEXTAREA,
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
