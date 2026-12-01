"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import { cn } from "cn";
import { Check, ChevronDown } from "lucide-react";
import type { HTMLMotionProps } from "motion/react";
import * as m from "motion/react-m";
import { useState } from "react";
import { chevronMotion, popupMotion } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

/** Opacidade do rótulo mono dentro da pílula (0,7 no protótipo); o `themeContrast.test.ts` lê esta constante. */
export const PILL_EYEBROW_OPACITY = 0.7;

// Largura padrão do conteúdo do popup (o protótipo mede 232 com o padding de 6 de cada lado).
const DEFAULT_POPUP_MIN_WIDTH = 220;
// O padding de 6px de cada lado do popup, em border-box.
const POPUP_PADDING_X = 12;

/**
 * Escolha de um valor em popover, usada pelos filtros do histórico (PA-D3/T6). A semântica é de
 * `Select` (listbox com valor), não de menu de ações. Os valores finos vêm do protótipo de Passagens
 * (`medidas-fechamento.md` §2): pílula de 44px com a largura do conteúdo (teto de 320), popup 52px abaixo
 * do topo do gatilho (44 + 8) em `bg-menu`/`shadow-menu` com raio 22, opções de 42px com 1px entre
 * elas e o `Check` reservado. Entrada e saída do popup e o giro do chevron são do Motion (presets de
 * `src/lib/motion.ts`); nenhuma classe de transição de CSS corre atrás deles.
 */
export function Select({
  value,
  onValueChange,
  options,
  label,
  placeholder,
  popupMinWidth,
  className,
  eyebrow,
}: {
  value: string | null;
  onValueChange: (value: string) => void;
  options: readonly SelectOption[];
  label: string;
  placeholder?: string;
  // Largura mínima do CONTEÚDO do popup (220 por padrão; 320 no Item); o popup soma o padding de 6+6.
  popupMinWidth?: number;
  className?: string;
  // Rótulo mono curto dentro do gatilho (usado pelas pílulas de filtro).
  eyebrow?: string;
}) {
  const reduce = usePrefersReducedMotion();
  const [open, setOpen] = useState(false);
  const popup = popupMotion(reduce);
  const chevron = chevronMotion(open, reduce);
  const popupWidth =
    (popupMinWidth ?? DEFAULT_POPUP_MIN_WIDTH) + POPUP_PADDING_X;

  return (
    <BaseSelect.Root
      value={value ?? null}
      onValueChange={(next) => onValueChange(String(next))}
      items={options}
      open={open}
      onOpenChange={(next) => setOpen(next)}
    >
      <BaseSelect.Trigger
        aria-label={label}
        className={cn(
          "flex h-11 max-w-[320px] min-w-0 items-center justify-between gap-2 rounded-full bg-card pr-3.5 pl-4",
          "font-heading text-sm font-bold leading-[normal] select-none",
          "transition-colors hover:bg-accent focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-ring/50",
          "outline-none",
          className,
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          {eyebrow !== undefined && (
            <span
              className="font-mono text-[11px] font-medium tracking-[0.66px] uppercase"
              style={{ opacity: PILL_EYEBROW_OPACITY }}
            >
              {eyebrow}
            </span>
          )}
          <BaseSelect.Value
            placeholder={placeholder ?? label}
            className="min-w-0 truncate"
          />
        </span>
        <BaseSelect.Icon className="flex-none">
          <m.span
            data-slot="select-chevron"
            className="flex"
            initial={false}
            animate={chevron.animate}
            transition={chevron.transition}
          >
            <ChevronDown aria-hidden="true" className="size-3.5" />
          </m.span>
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner
          side="bottom"
          align="start"
          alignItemWithTrigger={false}
          sideOffset={8}
          className="z-50"
        >
          <BaseSelect.Popup
            data-slot="select-popup"
            className="origin-[var(--transform-origin)] rounded-[22px] bg-menu p-1.5 shadow-menu outline-none select-none"
            style={{ minWidth: popupWidth }}
            render={(popupProps, state) => (
              <m.div
                {...(popupProps as HTMLMotionProps<"div">)}
                initial={popup.initial}
                animate={state.open ? popup.open : popup.closed}
              />
            )}
          >
            <BaseSelect.List className="flex max-h-[var(--available-height)] scroll-py-2 flex-col gap-px overflow-y-auto">
              {options.map((option) => (
                <BaseSelect.Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                  className={cn(
                    "group/option flex min-h-[42px] cursor-default items-center gap-2.5 rounded-[14px] pr-3.5 pl-2.5",
                    "text-[14.5px] leading-[normal] font-normal text-foreground outline-none select-none",
                    "focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                    "data-[selected]:font-semibold data-highlighted:bg-accent",
                  )}
                >
                  <BaseSelect.ItemIndicator
                    keepMounted
                    className="flex size-4 flex-none items-center justify-center opacity-0 group-data-[selected]/option:opacity-100"
                  >
                    <Check
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={2.4}
                    />
                  </BaseSelect.ItemIndicator>
                  <BaseSelect.ItemText>{option.label}</BaseSelect.ItemText>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}
