"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import { cn } from "cn";
import { Check, ChevronDown } from "lucide-react";

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

/**
 * Escolha de um valor em popover, usada pelos filtros do histórico (PA-D3/T6). A semântica é de
 * `Select` (listbox com valor), não de menu de ações. Os valores finos vêm do protótipo de Passagens:
 * pílula de 44px, painel `bg-menu`/`shadow-menu` com raio 22 e opções de no mínimo 42px.
 */
export function Select({
  value,
  onValueChange,
  options,
  label,
  placeholder,
  minWidth,
  className,
  eyebrow,
}: {
  value: string | null;
  onValueChange: (value: string) => void;
  options: readonly SelectOption[];
  label: string;
  placeholder?: string;
  minWidth?: number;
  className?: string;
  // Rótulo mono curto dentro do gatilho (usado pelas pílulas de filtro).
  eyebrow?: string;
}) {
  return (
    <BaseSelect.Root
      value={value ?? null}
      onValueChange={(next) => onValueChange(String(next))}
      items={options}
    >
      <BaseSelect.Trigger
        aria-label={label}
        className={cn(
          "flex h-11 min-w-0 max-w-full items-center justify-between gap-2 rounded-full bg-card px-4",
          "font-heading text-sm font-bold leading-[normal] select-none",
          "transition-colors hover:bg-accent focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-ring/50",
          "outline-none",
          className,
        )}
        style={minWidth === undefined ? undefined : { minWidth }}
      >
        <span className="flex min-w-0 items-center gap-2">
          {eyebrow !== undefined && (
            <span className="font-mono text-[11px] font-medium tracking-[0.66px] uppercase opacity-70">
              {eyebrow}
            </span>
          )}
          <BaseSelect.Value
            placeholder={placeholder ?? label}
            className="min-w-0 truncate"
          />
        </span>
        <BaseSelect.Icon className="flex-none">
          <ChevronDown aria-hidden="true" className="size-3.5" />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner sideOffset={4} className="z-50">
          <BaseSelect.Popup
            className="origin-[var(--transform-origin)] rounded-[22px] bg-menu p-1.5 shadow-menu outline-none select-none"
            style={minWidth === undefined ? undefined : { minWidth }}
          >
            <BaseSelect.List className="max-h-[var(--available-height)] overflow-y-auto scroll-py-2">
              {options.map((option) => (
                <BaseSelect.Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                  className={cn(
                    "flex min-h-[42px] cursor-default items-center gap-2 rounded-[14px] px-2.5",
                    "text-sm font-normal text-foreground outline-none select-none",
                    "data-highlighted:bg-accent",
                  )}
                >
                  <BaseSelect.ItemIndicator className="flex-none">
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
