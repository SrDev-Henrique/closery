"use client";

import { Switch } from "@base-ui/react/switch";
import { cn } from "cn";
import type { LucideIcon } from "lucide-react";
import type { HTMLMotionProps } from "motion/react";
import * as m from "motion/react-m";
import { useId } from "react";

import { knobTransition } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

// Trilho 46 − botão 22 − 2 × 3 de folga = 18px de curso.
const KNOB_TRAVEL_PX = 18;

/**
 * Uma opção de liga/desliga em linha, para as folhas de filtro ("Só as paradas", handoff #4 README §3).
 * A linha inteira é o switch (`Switch.Root` do Base UI como um `<button>`): linha de 52 em `accent`, ícone
 * opcional de 17 na tinta de aviso, rótulo em Satoshi 700 15, trilho 46×28 e botão de 22. O botão desliza
 * pela mola `knob` (`knobTransition`); com movimento reduzido chega na hora. Nasce no lugar certo
 * (`initial={false}`): na carga e na hidratação nada anima. Controlado: o pai guarda `checked`.
 * O trilho desligado (`seg` sobre `accent`) quase não se separa da linha: o estado é carregado pelo botão
 * (4,8:1) e pelo `aria-checked`, como no protótipo; os pares estão em `themeContrast.test.ts`.
 */
export function SwitchRow({
  label,
  description,
  icon: Icon,
  checked,
  onCheckedChange,
  disabled = false,
}: {
  label: string;
  description?: string;
  icon?: LucideIcon;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  const reduce = usePrefersReducedMotion();
  const labelId = useId();
  const descriptionId = useId();

  return (
    <Switch.Root
      nativeButton
      render={<button type="button" />}
      data-slot="switch-row"
      checked={checked}
      onCheckedChange={(next) => onCheckedChange(next)}
      disabled={disabled}
      aria-labelledby={labelId}
      aria-describedby={description ? descriptionId : undefined}
      className={cn(
        "group/switch flex min-h-13 w-full items-center gap-3 rounded-[20px] bg-accent pr-3.5 pl-4 text-left text-foreground outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring",
        "disabled:cursor-default disabled:opacity-45",
      )}
    >
      {Icon && (
        <Icon
          aria-hidden="true"
          strokeWidth={2.2}
          className="size-[17px] shrink-0 text-warning-foreground"
        />
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 py-2.5">
        <span
          id={labelId}
          className="font-heading text-[15px] leading-[normal] font-bold"
        >
          {label}
        </span>
        {description && (
          <span
            id={descriptionId}
            className="font-sans text-[13px] leading-[normal] text-muted-foreground"
          >
            {description}
          </span>
        )}
      </span>
      <span
        aria-hidden="true"
        data-slot="switch-row-track"
        className="relative h-7 w-[46px] flex-none rounded-full bg-seg transition-colors group-data-checked/switch:bg-warning-foreground motion-reduce:transition-none"
      >
        <Switch.Thumb
          data-slot="switch-row-knob"
          className="absolute top-[3px] left-[3px] size-[22px] rounded-full bg-muted-foreground shadow-thumb group-data-checked/switch:bg-card"
          render={(thumbProps) => (
            <m.span
              {...(thumbProps as HTMLMotionProps<"span">)}
              initial={false}
              animate={{ x: checked ? KNOB_TRAVEL_PX : 0 }}
              transition={knobTransition(reduce)}
            />
          )}
        />
      </span>
    </Switch.Root>
  );
}
