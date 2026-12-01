"use client";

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
 * Botão de filtros do celular, com o selo de filtros ativos. Aperta a 0,94 (botão só de ícone) e não
 * declara `aria-haspopup`: com ele o `PressButton` não encolhe.
 */
export function FiltersButton({
  count,
  onClick,
}: {
  count: number;
  onClick: () => void;
}) {
  const label =
    count === 0
      ? "Filtros"
      : `Filtros (${pluralize(count, "ativo", "ativos")})`;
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
            <SlidersHorizontal aria-hidden="true" className="size-5" />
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
