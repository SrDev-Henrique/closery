"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import type { FilterOption } from "@/components/filters/types";
import { PressButton } from "@/components/motion/PressButton";

// "md" é o de hoje (Passagens): 44 em todas as larguras. "sm" é o do sheet de Solicitações (SE-E7): a pílula
// mede 40 em md+ (o protótipo) e 44 visuais abaixo de 860 (T7; o desvio "alvos de 44" da §2.4 da spec cita os
// chips), igual aos chips do sheet de Passagens no celular. Classes inteiras e estáticas.
const CHIP_SIZE = {
  md: "h-11 min-w-11",
  sm: "h-10 min-w-10 leading-[normal] max-md:h-11 max-md:min-w-11",
} as const;

/** Chips de escolha única (Turno, Situação, Status): um rádio por opção, pílula de 44px (`sm`: 40, com área de 44 no celular). */
export function ChipGroup({
  label,
  value,
  options,
  onChange,
  size = "md",
}: {
  label: string;
  value: string;
  options: readonly FilterOption[];
  onChange: (value: string) => void;
  size?: "md" | "sm";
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
          className={cn(
            "flex items-center justify-center rounded-full px-4 font-heading text-sm font-bold outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring",
            CHIP_SIZE[size],
            value === option.value
              ? "bg-primary text-primary-foreground"
              : "bg-accent text-foreground",
          )}
        >
          {option.label}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
