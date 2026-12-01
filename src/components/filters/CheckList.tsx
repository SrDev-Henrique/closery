"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Check } from "lucide-react";

import type { FilterOption } from "@/components/filters/types";

/** Lista de escolha única com visto na linha marcada (Item): uma lista longa que rola dentro da folha. */
export function CheckList({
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
      className="flex flex-col gap-1 rounded-[22px] bg-accent p-1"
    >
      {options.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          className={`flex min-h-[46px] items-center gap-2 rounded-[18px] px-2.5 text-left text-sm leading-[1.35] outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring ${
            value === option.value ? "font-semibold" : "font-normal"
          }`}
        >
          <Check
            aria-hidden="true"
            className={`size-4 flex-none ${value === option.value ? "opacity-100" : "opacity-0"}`}
          />
          {option.label}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
