import { Input as InputPrimitive } from "@base-ui/react/input";
import { cn } from "cn";
import type * as React from "react";

import {
  SURFACE_FIELD_TONE,
  type SurfaceFieldTone,
} from "@/components/ui/surface-field";

const DEFAULT_INPUT =
  "h-9 w-full min-w-0 max-md:h-11 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40";

// `surface` (handoff #3, PD-E12): 44px e 16px em toda largura (nada de `max-md:h-11` nem
// `md:text-sm`), raio 16, sem borda. O fundo e o foco vêm do `tone`.
const SURFACE_INPUT =
  "h-11 w-full min-w-0 rounded-[16px] border-0 px-4 text-base outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50";

type InputProps = React.ComponentProps<"input"> &
  (
    | { variant?: "default"; tone?: never }
    | { variant: "surface"; tone?: SurfaceFieldTone }
  );

function Input({
  className,
  type,
  variant = "default",
  tone = "accent",
  ...props
}: InputProps) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      data-variant={variant}
      data-tone={variant === "surface" ? tone : undefined}
      className={cn(
        variant === "surface"
          ? `${SURFACE_INPUT} ${SURFACE_FIELD_TONE[tone]}`
          : DEFAULT_INPUT,
        className,
      )}
      {...props}
    />
  );
}

export { Input };
