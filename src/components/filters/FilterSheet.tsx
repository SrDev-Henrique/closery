"use client";

import { cn } from "cn";
import { X } from "lucide-react";
import type { ReactNode } from "react";

import { PressButton } from "@/components/motion/PressButton";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

/**
 * Casco da folha de filtros: `Sheet` do Base UI preso embaixo, alça, título, fechar, corpo que rola
 * (`children`: as seções) e rodapé fixo com "Limpar" e o botão de confirmação (`confirmLabel`, que só
 * fecha: os filtros já foram aplicados a cada escolha; aceita nós, para o "Ver N" ter um rótulo por
 * largura). `width="default"` é a folha do celular de Passagens (`max-height` 86%); `width="wide"` é a
 * das Solicitações: continua ancorada embaixo (entra pela base, com o mesmo `sheetMotion`) e de 860px
 * em diante fica centrada na janela, com 640 de largura e `max-height` de `calc(100% - 48px)`; abaixo de
 * 860, largura total e 88%. Não sabe de histórico nem de URL.
 */
export function FilterSheet({
  open,
  onOpenChange,
  title,
  ariaLabel,
  clearLabel,
  clearDisabled,
  onClear,
  confirmLabel,
  width = "default",
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  ariaLabel?: string;
  clearLabel: string;
  clearDisabled: boolean;
  onClear: () => void;
  confirmLabel: ReactNode;
  width?: "default" | "wide";
  children: ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        motionKind="drawer"
        showCloseButton={false}
        overlayClassName="bg-scrim supports-backdrop-filter:backdrop-blur-none"
        aria-label={ariaLabel}
        data-width={width}
        className={cn(
          "gap-0 rounded-t-[32px] border-0 bg-card p-0 shadow-sheet data-[side=bottom]:border-t-0",
          width === "wide"
            ? "max-md:max-h-[88%] md:mx-auto md:max-h-[calc(100%-48px)] md:max-w-[640px]"
            : "max-h-[86%]",
        )}
      >
        <div className="flex justify-center pt-2.5 pb-0.5">
          <span
            aria-hidden="true"
            className="h-[5px] w-10 rounded-[9px] bg-muted-foreground/45"
          />
        </div>
        <div className="flex items-center justify-between px-5 pt-1.5 pb-2.5">
          <span className="font-heading text-[26px] leading-[normal] font-black tracking-[-0.02em]">
            {title}
          </span>
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  aria-label={`Fechar ${title.toLowerCase()}`}
                  onClick={() => onOpenChange(false)}
                  className="-my-0.5 -mr-0.5 flex size-11 items-center justify-center rounded-full outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring"
                />
              }
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-accent">
                <X aria-hidden="true" className="size-4" />
              </span>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              {`Fechar ${title.toLowerCase()}`}
            </TooltipContent>
          </Tooltip>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-5 pt-2 pb-5">
          {children}
        </div>

        <div className="flex gap-2.5 border-t border-border px-5 pt-3 pb-5.5">
          <PressButton
            type="button"
            aria-disabled={clearDisabled ? true : undefined}
            {...(clearDisabled ? { whileTap: undefined } : {})}
            onClick={() => {
              if (!clearDisabled) onClear();
            }}
            className={cn(
              "h-[52px] rounded-full bg-accent px-5 font-heading text-[15px] leading-[normal] font-bold text-foreground outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring",
              "aria-disabled:cursor-default aria-disabled:opacity-45",
            )}
          >
            {clearLabel}
          </PressButton>
          <PressButton
            type="button"
            onClick={() => onOpenChange(false)}
            className="h-[52px] flex-1 rounded-full bg-primary font-heading text-[15px] leading-[normal] font-bold text-primary-foreground outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring"
          >
            {confirmLabel}
          </PressButton>
        </div>
      </SheetContent>
    </Sheet>
  );
}
