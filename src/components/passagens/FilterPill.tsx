"use client";

import { Select, type SelectOption } from "@/components/ui/select";

/** Pílula de filtro do desktop: rótulo mono + valor, com o primitivo `Select` por baixo. */
export function FilterPill({
  label,
  value,
  options,
  onSelect,
  popupMinWidth,
}: {
  label: string;
  value: string;
  options: readonly SelectOption[];
  onSelect: (value: string) => void;
  // Largura mínima do conteúdo do popup (220; 320 no Item). O gatilho tem a largura do valor.
  popupMinWidth?: number;
}) {
  return (
    <Select
      label={label}
      eyebrow={label}
      value={value}
      options={options}
      onValueChange={onSelect}
      popupMinWidth={popupMinWidth}
      className={
        value === options[0]?.value
          ? undefined
          : "bg-primary text-primary-foreground hover:bg-primary/90"
      }
    />
  );
}
