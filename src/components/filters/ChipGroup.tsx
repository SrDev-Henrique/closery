"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import type { FilterOption } from "@/components/filters/types";
import { PressButton } from "@/components/motion/PressButton";

/** Chips de escolha única (Turno, Situação): um rádio por opção, pílula de 44px. */
export function ChipGroup({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly FilterOption[];
  onChange: (value: string) => void;
}) {
  return (
    <RadioGroup
      aria-label={label}
      value={value}
      onValueChange={(next) => onChange(String(next))}
      className="flex flex-wrap gap-2"
    >
      {options.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          nativeButton
          render={<PressButton />}
          className={`flex h-11 min-w-11 items-center justify-center rounded-full px-4 font-heading text-sm font-bold outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring ${
            value === option.value
              ? "bg-primary text-primary-foreground"
              : "bg-accent text-foreground"
          }`}
        >
          {option.label}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
