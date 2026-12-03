import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";
import type * as React from "react";

type NativeSelectProps = Omit<React.ComponentProps<"select">, "size"> & {
  size?: "sm" | "default";
  // `surface` é o campo de fundo cheio do modal dos cadastros (a mesma voz do `Input variant="surface"`): 44px
  // e 16px em toda largura, raio 16, sem borda, fundo `accent` e foco em anel de 2px. O padrão não muda.
  variant?: "default" | "surface";
  // Soma-se às classes do `<select>` (o `className` vai para o wrapper): a altura de 52 e o anel de erro do modal.
  selectClassName?: string;
};

const DEFAULT_SELECT =
  "h-9 w-full min-w-0 max-md:h-11 appearance-none rounded-lg border border-input bg-transparent py-1 pr-8 pl-2.5 text-base md:text-sm transition-colors outline-none select-none selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[size=sm]:rounded-[min(var(--radius-md),10px)] data-[size=sm]:py-0.5 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40";

const SURFACE_SELECT =
  "h-11 w-full min-w-0 appearance-none rounded-[16px] border-0 bg-accent py-1 pr-11 pl-4 text-base outline-none select-none selection:bg-primary selection:text-primary-foreground focus-visible:ring-2 focus-visible:ring-foreground disabled:pointer-events-none disabled:cursor-not-allowed";

function NativeSelect({
  className,
  size = "default",
  variant = "default",
  selectClassName,
  ...props
}: NativeSelectProps) {
  const surface = variant === "surface";

  return (
    <div
      className={cn(
        "group/native-select relative w-fit has-[select:disabled]:opacity-50",
        className,
      )}
      data-slot="native-select-wrapper"
      data-size={size}
    >
      <select
        data-slot="native-select"
        data-size={size}
        data-variant={variant}
        className={cn(
          surface ? SURFACE_SELECT : DEFAULT_SELECT,
          selectClassName,
        )}
        {...props}
      />
      <ChevronDownIcon
        className={cn(
          "pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground select-none",
          surface && "right-4",
        )}
        aria-hidden="true"
        data-slot="native-select-icon"
      />
    </div>
  );
}

function NativeSelectOption({
  className,
  ...props
}: React.ComponentProps<"option">) {
  return (
    <option
      data-slot="native-select-option"
      className={cn("bg-[Canvas] text-[CanvasText]", className)}
      {...props}
    />
  );
}

function NativeSelectOptGroup({
  className,
  ...props
}: React.ComponentProps<"optgroup">) {
  return (
    <optgroup
      data-slot="native-select-optgroup"
      className={cn("bg-[Canvas] text-[CanvasText]", className)}
      {...props}
    />
  );
}

export { NativeSelect, NativeSelectOptGroup, NativeSelectOption };
