"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { cn } from "cn";
import { XIcon } from "lucide-react";
import type { HTMLMotionProps } from "motion/react";
import * as m from "motion/react-m";
import type * as React from "react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { dialogMotion, overlayMotion } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

function Dialog({ ...props }: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger({ ...props }: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal({ ...props }: DialogPrimitive.Portal.Props) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose({ ...props }: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

// O véu e o painel são do Motion (library-docs §23), como no Sheet: o `render` do Base UI recebe o
// estado, e o `m.div` vai ao alvo aberto ou fechado (presets de src/lib/motion.ts). A saída leva
// opacidade: é por ela que o Base UI espera a animação antes de desmontar. Com movimento reduzido, só um
// fade curto. Sem classes de transição de CSS (`animate-in`, `zoom-in`): elas correriam atrás do Motion.
// O véu é o `--scrim` (.45, SC-D9) e não desfoca o fundo.
function DialogOverlay({
  className,
  ...props
}: DialogPrimitive.Backdrop.Props) {
  const reduce = usePrefersReducedMotion();
  const preset = overlayMotion(reduce);
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 isolate z-50 bg-scrim supports-backdrop-filter:backdrop-blur-none",
        className,
      )}
      {...props}
      render={(backdropProps, state) => (
        <m.div
          {...(backdropProps as HTMLMotionProps<"div">)}
          initial={preset.initial}
          animate={state.open ? preset.open : preset.closed}
        />
      )}
    />
  );
}

// A casca global (SF-E15): painel `--card`, raio 32, padding 24, gap 18, a sombra do token e o anel de
// 1px (no escuro o painel fica a 1,28:1 contra o véu: quem o separa é a sombra e o anel). De 860 (`md:`)
// em diante, 480 de largura centrado pelas propriedades `top`/`left` e `translate` do Tailwind (o
// `translate` não conflita com o `transform` do Motion); abaixo, preso a 12px das bordas embaixo. A
// altura máxima é em `dvh` (nunca `vh`) com rolagem interna, e a única coluna do grid é `minmax(0,1fr)`
// para uma URL longa não alargar o painel. Com o X, o cabeçalho reserva o espaço dele.
const CONTENT_CLASS =
  "fixed inset-x-3 bottom-3 z-50 grid max-h-[calc(100dvh-24px)] grid-cols-[minmax(0,1fr)] gap-[18px] overflow-y-auto overscroll-contain rounded-[32px] bg-card p-6 text-sm text-card-foreground shadow-dialog ring-1 ring-foreground/10 outline-none md:inset-x-auto md:top-1/2 md:bottom-auto md:left-1/2 md:w-[480px] md:-translate-x-1/2 md:-translate-y-1/2";
const WITH_CLOSE_CLASS = "[&_[data-slot=dialog-header]]:pr-10";

// A variante `lg`: o painel de um editor (o "Editar avatar" da Conta), em vez de um formulário curto. Sem
// padding nem gap (quem usa monta o cabeçalho, o corpo e o rodapé, cada um com o seu), em coluna, sem
// rolagem própria (o corpo rola) e em `--background`, para os cartões de dentro se separarem dele. De 860 em
// diante: 960 de largura por 680 de altura, centrado, e nunca mais que a janela menos 48 (em `dvh`). Abaixo
// disso o editor ocupa a tela inteira (sem raio, sem as bordas de 12px do painel curto): o handoff da Conta
// pede tela cheia no celular. Só tamanho e forma: o véu, o movimento, o foco e o Esc são os da casca.
const LARGE_CLASS =
  "flex flex-col gap-0 overflow-hidden rounded-[34px] bg-background p-0 max-md:inset-0 max-md:h-dvh max-md:max-h-none max-md:rounded-none md:h-[min(680px,calc(100dvh-48px))] md:w-[min(960px,calc(100%-48px))]";

// O X do painel, com o nome "Fechar" e o tooltip "Fechar" (todo controle só com ícone ganha os dois). A casca
// o põe no canto; a variante `lg` deixa quem usa pôr o X no cabeçalho, no tamanho e na cor do desenho dele.
function DialogCloseButton({
  className,
  ...props
}: React.ComponentProps<typeof Button>) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <DialogPrimitive.Close
            data-slot="dialog-close"
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Fechar"
                className={className}
                {...props}
              />
            }
          />
        }
      >
        <XIcon aria-hidden="true" />
      </TooltipTrigger>
      <TooltipContent side="bottom">Fechar</TooltipContent>
    </Tooltip>
  );
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  size = "default",
  ...props
}: DialogPrimitive.Popup.Props & {
  showCloseButton?: boolean;
  size?: "default" | "lg";
}) {
  const reduce = usePrefersReducedMotion();
  const preset = dialogMotion(reduce);
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Popup
        data-slot="dialog-content"
        data-size={size}
        className={cn(
          CONTENT_CLASS,
          size === "lg" && LARGE_CLASS,
          showCloseButton && WITH_CLOSE_CLASS,
          className,
        )}
        {...props}
        render={(popupProps, state) => (
          <m.div
            {...(popupProps as HTMLMotionProps<"div">)}
            initial={preset.initial}
            animate={state.open ? preset.open : preset.closed}
          />
        )}
      >
        {children}
        {showCloseButton && (
          <DialogCloseButton className="absolute top-4 right-4" />
        )}
      </DialogPrimitive.Popup>
    </DialogPortal>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-1.5", className)}
      {...props}
    />
  );
}

// Sem a faixa de antes (`border-t bg-accent/50`, P83): o painel e o rodapé são o mesmo fundo; os botões
// ficam à direita com gap 8 (`pill-dialog`, 48) e quebram para a linha de baixo se o rótulo não couber.
function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean;
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn("flex flex-wrap justify-end gap-2", className)}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close
          render={<Button variant="accent" size="pill-dialog" />}
        >
          Fechar
        </DialogPrimitive.Close>
      )}
    </div>
  );
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn(
        "font-heading text-[26px] leading-[normal] font-black tracking-[-0.02em] break-words",
        className,
      )}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        "text-[15px] leading-[1.5] break-words text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogCloseButton,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
