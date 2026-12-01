"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import { cn } from "cn";
import { Check, ChevronDown } from "lucide-react";

export type ShiftOption = {
  value: string;
  name: string;
  hours: string;
};

// Campos escuros do preenchimento (handoff #3, §1.2): o gatilho do turno e o
// campo de data são pílulas retangulares de 64px, raio 24, fundo `--on-pastel`
// (#1c1b19 nos dois temas) e tinta `--on-pastel-ink`. Primitivo de Select do
// Base UI: semântica de lista com valor (Não é menu de ações). Não reaproveita
// o `ui/select` das pílulas de filtro, que tem outra altura/raio/token.
const FIELD =
  "min-h-16 rounded-[24px] border-0 bg-on-pastel px-5 py-2.5 text-on-pastel-ink";
const EYEBROW =
  "font-mono text-[11px] font-medium leading-none tracking-[0.06em] uppercase opacity-65";

export function ShiftSelect({
  value,
  options,
  onValueChange,
  label = "Turno",
  disabled = false,
}: {
  value: string;
  options: readonly ShiftOption[];
  onValueChange: (value: string) => void;
  label?: string;
  disabled?: boolean;
}) {
  const current = options.find((option) => option.value === value);
  return (
    <BaseSelect.Root
      value={value}
      disabled={disabled}
      onValueChange={(next) => onValueChange(String(next))}
      items={options.map((option) => ({
        value: option.value,
        label: option.name,
      }))}
    >
      <BaseSelect.Trigger
        aria-label={label}
        className={cn(
          FIELD,
          "flex w-full items-center gap-3 text-left outline-none select-none",
          "data-disabled:cursor-not-allowed data-disabled:opacity-60",
          "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-on-pastel",
        )}
      >
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className={EYEBROW}>{label}</span>
          <span className="flex flex-wrap items-baseline gap-2.5">
            <span className="font-heading text-[20px] leading-none font-black">
              {current?.name ?? ""}
            </span>
            <span className={cn(EYEBROW, "text-[14px] normal-case opacity-75")}>
              {current?.hours ?? ""}
            </span>
          </span>
        </span>
        <ChevronDown
          aria-hidden
          className="size-4 flex-none"
          strokeWidth={2.4}
        />
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner sideOffset={8} className="z-50">
          <BaseSelect.Popup className="max-w-(--available-width) rounded-[22px] bg-menu p-1.5 shadow-menu outline-none select-none">
            <BaseSelect.List className="max-h-(--available-height) overflow-y-auto">
              {options.map((option) => (
                <BaseSelect.Item
                  key={option.value}
                  value={option.value}
                  className={cn(
                    "flex min-h-[46px] cursor-default items-center gap-2.5 rounded-[14px] px-3.5 outline-none select-none",
                    "data-highlighted:bg-accent",
                  )}
                >
                  <BaseSelect.ItemIndicator className="flex-none">
                    <Check aria-hidden className="size-4" strokeWidth={2.6} />
                  </BaseSelect.ItemIndicator>
                  <BaseSelect.ItemText className="flex-1 font-heading text-[15px] font-bold">
                    {option.name}
                  </BaseSelect.ItemText>
                  <span className={cn(EYEBROW, "text-[13px] normal-case")}>
                    {option.hours}
                  </span>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}

// O campo de data usa o mesmo desenho do gatilho de turno, com o input nativo
// transparente por cima (o seletor de data do aparelho continua disponível).
export function DarkField({
  id,
  label,
  value,
  onChange,
  min,
  max,
  disabled,
  onBlur,
  onKeyDown,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  disabled?: boolean;
  onBlur?: () => void;
  onKeyDown?: (event: React.KeyboardEvent<HTMLInputElement>) => void;
}) {
  return (
    <label
      htmlFor={id}
      className={cn(
        FIELD,
        "flex min-w-45 scheme-dark flex-col justify-center gap-1",
        "has-disabled:cursor-not-allowed has-disabled:opacity-60",
        "focus-within:outline-2 focus-within:outline-solid focus-within:outline-offset-2 focus-within:outline-on-pastel",
      )}
    >
      <span className={EYEBROW}>{label}</span>
      <input
        id={id}
        type="date"
        min={min}
        max={max}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        className="h-11 w-full min-w-0 bg-transparent font-heading text-[20px] leading-none font-black text-on-pastel-ink outline-none"
      />
    </label>
  );
}
