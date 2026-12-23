"use client";

import { cn } from "cn";
import { Minus, Plus } from "lucide-react";
import { type ChangeEvent, type KeyboardEvent, useState } from "react";

import { PressButton } from "@/components/motion/PressButton";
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
import { PRESS_SCALE_COUNTER } from "@/lib/motion";

// O botão do contador: 40px de desenho em todas as larguras (PD-E16). Abaixo de 860px o `::after` de 2px
// por lado dá a área de toque de 44px sem mudar o desenho (cabe dentro da pílula de 48). O aperto é do
// Motion (`PressButton`, 0,9): por isso a lista de transições não tem `transform`.
const STEP_BUTTON =
  "grid size-10 flex-none place-items-center rounded-full border-0 outline-none transition-[background-color,color,opacity] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground focus-visible:outline-solid disabled:pointer-events-none max-md:relative max-md:after:absolute max-md:after:-inset-0.5 max-md:after:content-[''] [&_svg]:pointer-events-none";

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
  tone = "accent",
  showUnit = true,
}: {
  label: string;
  unit: string;
  value: number;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
  disabled?: boolean;
  min?: number;
  // O fundo da pílula: `card` quando o contador está dentro de um bloco `accent`.
  tone?: "accent" | "card";
  // false: quem monta mostra a unidade em outro lugar (a linha de item da nova solicitação).
  showUnit?: boolean;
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

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return;
    // Grava como no blur e não deixa o envio implícito do <form> (a correção) disparar.
    event.preventDefault();
    handleBlur();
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
      <div
        className={cn(
          "flex h-12 items-center gap-1 rounded-full p-1",
          tone === "card" ? "bg-card" : "bg-accent",
        )}
      >
        <Tooltip>
          <TooltipTrigger
            render={
              <PressButton
                type="button"
                pressScale={PRESS_SCALE_COUNTER}
                className={cn(
                  STEP_BUTTON,
                  "bg-transparent text-foreground disabled:opacity-35",
                )}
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
          className={cn(
            "w-14 max-md:h-11 border-0 bg-transparent dark:bg-transparent dark:disabled:bg-transparent text-center font-heading text-base md:text-[20px] leading-none font-black tabular-nums outline-none",
            value === 0 ? "text-muted-foreground" : "text-foreground",
            // Sobre `card`, o fundo de desabilitado do Input vira uma caixa cinza dentro da pílula.
            tone === "card" && "disabled:bg-transparent",
          )}
          aria-label={`Quantidade de ${label}`}
          value={draft ?? String(value)}
          disabled={disabled}
          onFocus={(event) => event.currentTarget.select()}
          onChange={handleChange}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
        />
        <Tooltip>
          <TooltipTrigger
            render={
              <PressButton
                type="button"
                pressScale={PRESS_SCALE_COUNTER}
                className={cn(
                  STEP_BUTTON,
                  "bg-primary text-primary-foreground hover:bg-primary/80 disabled:opacity-50",
                )}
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
      {showUnit && (
        <span className="min-w-[52px] text-[14px] leading-[normal] text-muted-foreground">
          {unit}
        </span>
      )}
    </fieldset>
  );
}
