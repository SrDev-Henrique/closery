"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { useId } from "react";

import { DIALOG_LABEL_CLASS } from "@/components/admin/dialogField";
import { FieldLegend, FieldSet } from "@/components/ui/field";
import {
  SECTOR_COLOR_BG,
  SECTOR_COLOR_LABELS,
  SECTOR_COLORS,
  type SectorColor,
} from "@/features/sectors/colors";
import { cn } from "@/lib/utils";

// Escolha da cor do setor: cinco opções fixas, cada uma com a amostra (18px) E o nome
// (ui-rules §2.1: a cor nunca é a única pista). Conjunto fechado e conhecido, então é um
// grupo de escolha, nunca um campo de texto. Nunca fica sem cor: o grupo sempre nasce com
// uma marcada (`defaultValue`) e clicar na marcada não a desmarca. Não guarda a escolha
// em formulário nativo; quem usa lê `onValueChange` e remonta (`key`) para voltar ao padrão.
export function SectorColorChoice({
  defaultValue,
  onValueChange,
  name = "color",
  legend = "Cor",
  disabled = false,
}: {
  defaultValue: SectorColor;
  onValueChange?: (color: SectorColor) => void;
  name?: string;
  legend?: string;
  disabled?: boolean;
}) {
  const legendId = useId();

  return (
    <FieldSet>
      <FieldLegend id={legendId} variant="label" className={DIALOG_LABEL_CLASS}>
        {legend}
      </FieldLegend>
      <RadioGroup
        name={name}
        defaultValue={defaultValue}
        disabled={disabled}
        aria-labelledby={legendId}
        onValueChange={(next) => onValueChange?.(next)}
        className="flex flex-wrap gap-2"
      >
        {SECTOR_COLORS.map((color) => (
          <Radio.Root
            key={color}
            value={color}
            className={cn(
              // Pílula de 44px (já é alvo de toque), em `accent` (separa-se do fundo do modal) e sem borda:
              // a borda transparente de 1px, com o `bg-clip-padding` do tema, deixaria o fundo menor.
              "group/color inline-flex h-11 items-center gap-2.5 rounded-full bg-accent px-3.5 text-sm font-semibold whitespace-nowrap transition-colors outline-none",
              "hover:brightness-[1.08] focus-visible:ring-[3px] focus-visible:ring-ring/50",
              // Marcada = primary, como o Toggle (muted = card na paleta nova e a borda de 1px não bastava).
              "data-checked:bg-primary data-checked:text-primary-foreground data-checked:hover:brightness-100",
              "data-disabled:pointer-events-none data-disabled:opacity-50",
            )}
          >
            {/* Na marcada a borda da amostra é a tinta da pílula (primary-foreground): no escuro
                a pílula é creme e a borda foreground/20 (creme) sumia com a amostra pastel. */}
            <span
              data-slot="sector-color-swatch"
              aria-hidden="true"
              className={cn(
                "size-[18px] shrink-0 rounded-full border border-foreground/20 group-data-checked/color:border-primary-foreground",
                SECTOR_COLOR_BG[color],
              )}
            />
            {SECTOR_COLOR_LABELS[color]}
          </Radio.Root>
        ))}
      </RadioGroup>
    </FieldSet>
  );
}
