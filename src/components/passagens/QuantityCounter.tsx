"use client";

import { Minus, Plus } from "lucide-react";
import { type ChangeEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { MAX_QUANTITY } from "@/features/handovers/limits";
import {
  parseQuantity,
  sanitizeQuantityInput,
  stepQuantity,
} from "@/features/handovers/quantity";

// Contador de uma contagem inteira de `min` (padrão 0) a 99.999 (ui-rules §2.2:
// número nunca em branco). Só dígitos; o campo pode ficar vazio, ou abaixo do
// mínimo, enquanto a pessoa digita (buffer local), mas ao sair vira o mínimo e
// ele é o valor salvo.
export function QuantityCounter({
  label,
  unit,
  value,
  onChange,
  onCommit,
  disabled = false,
  min = 0,
}: {
  label: string;
  unit: string;
  value: number;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
  disabled?: boolean;
  min?: number;
}) {
  // null = o campo mostra `value`; texto = a pessoa está digitando.
  const [draft, setDraft] = useState<string | null>(null);

  function step(delta: 1 | -1) {
    const next = stepQuantity(value, delta, min);
    setDraft(null);
    onChange(next);
    onCommit?.(next);
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const text = sanitizeQuantityInput(event.target.value);
    setDraft(text);
    const parsed = parseQuantity(text);
    if (parsed !== null && parsed >= min) onChange(parsed);
  }

  function handleBlur() {
    if (draft === null) return;
    const final = Math.max(parseQuantity(draft) ?? min, min);
    setDraft(null);
    onChange(final);
    onCommit?.(final);
  }

  return (
    <fieldset className="flex min-w-0 items-center gap-2.5">
      <legend className="sr-only">{label}</legend>
      <div className="flex h-12 items-center gap-1 rounded-full bg-surface2 p-1 max-md:h-[52px]">
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="surface"
                size="icon"
                className="size-10 rounded-full border-0 max-md:size-11"
                aria-label={`Diminuir ${label}`}
                disabled={disabled || value <= min}
                onClick={() => step(-1)}
              />
            }
          >
            <Minus className="size-4" strokeWidth={2.6} />
          </TooltipTrigger>
          <TooltipContent>Diminuir</TooltipContent>
        </Tooltip>
        <Input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={String(MAX_QUANTITY).length}
          autoComplete="off"
          className="w-14 max-md:h-11 border-0 bg-transparent text-center font-heading text-[20px] leading-none font-black tabular-nums outline-none max-md:text-base"
          aria-label={`Quantidade de ${label}`}
          value={draft ?? String(value)}
          disabled={disabled}
          onFocus={(event) => event.currentTarget.select()}
          onChange={handleChange}
          onBlur={handleBlur}
        />
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                size="icon"
                className="size-10 rounded-full border-0 max-md:size-11"
                aria-label={`Aumentar ${label}`}
                disabled={disabled || value >= MAX_QUANTITY}
                onClick={() => step(1)}
              />
            }
          >
            <Plus className="size-4" strokeWidth={2.6} />
          </TooltipTrigger>
          <TooltipContent>Aumentar</TooltipContent>
        </Tooltip>
      </div>
      <span className="min-w-[52px] text-[14px] text-muted-foreground">
        {unit}
      </span>
    </fieldset>
  );
}
