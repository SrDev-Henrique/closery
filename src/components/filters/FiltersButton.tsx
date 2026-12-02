"use client";

import { cn } from "cn";
import { SlidersHorizontal } from "lucide-react";

import { PressButton } from "@/components/motion/PressButton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { PRESS_SCALE_ICON } from "@/lib/motion";
import { pluralize } from "@/lib/plural";

/**
 * Botão de filtros, com o selo de filtros ativos. `variant="circle"` (padrão) é o círculo de 48 do
 * celular: aperta a 0,94 (botão só de ícone) e tem tooltip. `variant="pill"` é a pílula do desktop
 * (Solicitações): 44 de altura, ícone de 16 e o texto "Filtros", padding `0 16 0 14`, gap 8; com filtros
 * fica em `primary` e leva o contador de 20 dentro, em cores invertidas; aperta a 0,97 e não tem tooltip
 * (o texto já a nomeia). Nas duas, o nome acessível é "Filtros" ou "Filtros (N ativos)". Nenhuma declara
 * `aria-haspopup`: com ele o `PressButton` não encolhe.
 */
export function FiltersButton({
  count,
  onClick,
  variant = "circle",
}: {
  count: number;
  onClick: () => void;
  variant?: "circle" | "pill";
}) {
  const label =
    count === 0
      ? "Filtros"
      : `Filtros (${pluralize(count, "ativo", "ativos")})`;

  if (variant === "pill") {
    return (
      <PressButton
        type="button"
        aria-label={label}
        onClick={onClick}
        data-variant="pill"
        className={cn(
          "inline-flex h-11 flex-none items-center gap-2 rounded-full pr-4 pl-3.5 font-heading text-[14px] leading-[normal] font-bold whitespace-nowrap outline-none transition-colors focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-ring/50",
          count > 0
            ? "bg-primary text-primary-foreground"
            : "bg-card text-foreground hover:bg-accent",
        )}
      >
        <SlidersHorizontal
          aria-hidden="true"
          strokeWidth={2.2}
          className="size-4"
        />
        Filtros
        {count > 0 && (
          <span
            aria-hidden="true"
            data-slot="filters-count"
            className="h-5 min-w-5 rounded-full bg-primary-foreground px-1.5 text-center font-sans text-[11px] leading-5 font-bold text-primary tabular-nums"
          >
            {count}
          </span>
        )}
      </PressButton>
    );
  }

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <PressButton
            type="button"
            aria-label={label}
            onClick={onClick}
            pressScale={PRESS_SCALE_ICON}
            className="relative flex size-12 flex-none items-center justify-center rounded-full bg-card outline-none transition-colors hover:bg-accent focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <SlidersHorizontal
              aria-hidden="true"
              strokeWidth={2.2}
              className="size-5"
            />
            {count > 0 && (
              <span
                aria-hidden="true"
                className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 font-sans text-[11px] font-bold text-primary-foreground ring-3 ring-background"
              >
                {count}
              </span>
            )}
          </PressButton>
        }
      />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
