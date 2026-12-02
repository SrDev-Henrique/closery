"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import { cn } from "cn";
import { ChevronDown } from "lucide-react";
import * as m from "motion/react-m";
import { useState } from "react";

import { SelectItem, SelectPopup } from "@/components/ui/select";
import { chevronMotion } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

export type ShiftOption = {
  value: string;
  name: string;
  hours: string;
};

// Campos escuros do preenchimento (handoff #3, §1.2): o gatilho do turno e o
// campo de data são retângulos de no mínimo 64px, raio 24, fundo `--on-pastel`
// (#1c1b19 nos dois temas) e tinta `--on-pastel-ink`. O turno é um Select do
// Base UI (semântica de lista com valor, não menu de ações) e o popup e a opção
// vêm do `ui/select` (`SelectPopup`, `SelectItem`): o painel `--menu`, o
// `popupMotion` e o `Check` reservado são os mesmos dos filtros. Só o gatilho é
// dele: o rótulo "TURNO", o nome e o horário não cabem na pílula de 44.
const FIELD =
  "min-h-16 rounded-[24px] border-0 bg-on-pastel px-5 py-2.5 text-on-pastel-ink";
const EYEBROW =
  "font-mono text-[11px] font-medium leading-none tracking-[0.06em] uppercase opacity-65";

// O popup abre a 72px do topo do campo (protótipo): 64 do gatilho mais 8.
const POPUP_OFFSET = 8;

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
  const reduce = usePrefersReducedMotion();
  const [open, setOpen] = useState(false);
  const chevron = chevronMotion(open, reduce);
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
      open={open}
      onOpenChange={setOpen}
    >
      <BaseSelect.Trigger
        aria-label={label}
        className={cn(
          FIELD,
          "pr-[18px]",
          "flex w-full items-center gap-3 text-left outline-none select-none",
          "data-disabled:cursor-not-allowed data-disabled:opacity-60",
          "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-on-pastel",
        )}
      >
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className={EYEBROW}>{label}</span>
          <span className="flex flex-wrap items-baseline gap-2.5">
            <span className="font-heading text-[20px] leading-[normal] font-black">
              {current?.name ?? ""}
            </span>
            <span
              className={cn(
                EYEBROW,
                "text-[14px] leading-[normal] normal-case opacity-75",
              )}
            >
              {current?.hours ?? ""}
            </span>
          </span>
        </span>
        <m.span
          data-slot="select-chevron"
          className="flex flex-none"
          initial={false}
          animate={chevron.animate}
          transition={chevron.transition}
        >
          <ChevronDown aria-hidden className="size-4" strokeWidth={2.4} />
        </m.span>
      </BaseSelect.Trigger>
      <SelectPopup open={open} width="anchor" sideOffset={POPUP_OFFSET}>
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            className="min-h-[46px]"
          >
            <BaseSelect.ItemText className="min-w-0 flex-1 truncate font-heading text-[15px] leading-[normal] font-bold">
              {option.name}
            </BaseSelect.ItemText>
            <span className="flex-none font-mono text-[13px] leading-[normal] font-medium text-muted-foreground">
              {option.hours}
            </span>
          </SelectItem>
        ))}
      </SelectPopup>
    </BaseSelect.Root>
  );
}

// O campo de data usa o mesmo desenho do gatilho de turno, com o input nativo
// transparente por cima (o seletor de data do aparelho continua disponível).
// `flex 0 1 220px` com mínimo de 180 (protótipo): ao lado do turno cabe, e
// quando falta largura desce para a linha de baixo, sem crescer. O input não
// tem altura própria: o campo mede 64 pelo `min-h-16`, como o do turno.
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
        "flex min-w-45 flex-[0_1_220px] scheme-dark flex-col justify-center gap-1",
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
        className="w-full min-w-0 bg-transparent p-0 font-heading text-[20px] leading-[normal] font-black text-on-pastel-ink outline-none"
      />
    </label>
  );
}
