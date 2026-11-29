"use client";

import { Select, type SelectOption } from "@/components/ui/select";

/** Pílula de filtro do desktop: rótulo mono + valor, com o primitivo `Select` por baixo. */
export function FilterPill({
  label,
  value,
  options,
  onSelect,
  minWidth,
}: {
  label: string;
  value: string;
  options: readonly SelectOption[];
  onSelect: (value: string) => void;
  minWidth?: number;
}) {
  return (
    <Select
      label={label}
      eyebrow={label}
      value={value}
      options={options}
      onValueChange={onSelect}
      minWidth={minWidth}
      className={
        value === options[0]?.value
          ? undefined
          : "bg-primary text-primary-foreground hover:bg-primary/90"
      }
    />
  );
}
