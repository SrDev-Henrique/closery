"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Check } from "lucide-react";

import type { FilterOption } from "@/components/filters/types";

const ROW_WEIGHT = {
  md: { on: "font-semibold", off: "font-normal" },
  lg: { on: "font-bold", off: "font-medium" },
} as const;

/**
 * Lista de uma escolha só da folha de filtros (Item): linhas coladas dentro de uma superfície `accent`.
 * Medidas do protótipo: linha de 46px, raio 18, padding 8/14/8/12, gap 10, 14,5px com entrelinha 1,35;
 * o `Check` de 16px fica sempre reservado (`opacity-0` nas outras) e a marcada vai em 600.
 * `size="lg"` é o de Solicitações (protótipo): 15px, 500 e a marcada em 700.
 */
export function CheckList({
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
  size?: "md" | "lg";
}) {
  return (
    <RadioGroup
      aria-label={label}
      value={value}
      onValueChange={(next) => onChange(String(next))}
      className="flex flex-col rounded-[22px] bg-accent p-1"
    >
      {options.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          className={`flex min-h-[46px] items-center gap-2.5 rounded-[18px] py-2 pr-3.5 pl-3 text-left leading-[1.35] outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring ${
            size === "lg" ? "text-[15px]" : "text-[14.5px]"
          } ${ROW_WEIGHT[size][value === option.value ? "on" : "off"]}`}
        >
          <Check
            aria-hidden="true"
            className={`size-4 flex-none ${value === option.value ? "opacity-100" : "opacity-0"}`}
          />
          <span className="min-w-0 break-words">{option.label}</span>
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
