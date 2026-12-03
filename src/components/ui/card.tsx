import { cn } from "cn";
import type * as React from "react";

const CARD_SHARED =
  "group/card flex flex-col overflow-hidden bg-card text-sm text-card-foreground";

// Card das telas de hoje: não muda.
const CARD_DEFAULT =
  "gap-(--card-spacing) rounded-xl py-(--card-spacing) ring-1 ring-foreground/10 [--card-spacing:--spacing(4)] has-data-[slot=card-footer]:pb-0 has-[>img:first-child]:pt-0 data-[size=sm]:[--card-spacing:--spacing(3)] data-[size=sm]:has-data-[slot=card-footer]:pb-0 *:[img:first-child]:rounded-t-xl *:[img:last-child]:rounded-b-xl";

// Cards grandes do Início: raio 32px, padding 32px (22px abaixo de 860px), sem
// anel, sem borda e sem sombra (separam-se pela cor). O conteúdo vai direto nos
// filhos; CardHeader/CardContent somariam o próprio px e não são usados aqui.
const CARD_FEATURE =
  "gap-0 rounded-[32px] p-(--card-spacing) [--card-spacing:--spacing(8)] max-md:[--card-spacing:--spacing(5.5)]";

// Cartões da Solicitação completa (handoff #5): raio 30px, padding 26px (20px abaixo de 860px), gap 14px,
// sem anel, borda nem sombra (separam-se da página pela cor). O padding mora todo no `--card-spacing`
// (um dono por propriedade): quem usa só empilha os filhos, sem CardHeader/CardContent.
const CARD_PANEL =
  "gap-3.5 rounded-[30px] p-(--card-spacing) [--card-spacing:--spacing(6.5)] max-md:[--card-spacing:--spacing(5)]";

const CARD_BY_VARIANT = {
  default: CARD_DEFAULT,
  feature: CARD_FEATURE,
  panel: CARD_PANEL,
} as const;

function Card({
  className,
  size = "default",
  variant = "default",
  ...props
}: React.ComponentProps<"div"> & {
  size?: "default" | "sm";
  variant?: "default" | "feature" | "panel";
}) {
  return (
    <div
      data-slot="card"
      data-size={size}
      data-variant={variant}
      className={cn(CARD_SHARED, CARD_BY_VARIANT[variant], className)}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "group/card-header @container/card-header grid auto-rows-min items-start gap-1 rounded-t-xl px-(--card-spacing) has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-(--card-spacing)",
        className,
      )}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-title"
      className={cn(
        "font-heading text-base leading-snug font-medium group-data-[size=sm]/card:text-sm",
        className,
      )}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
        className,
      )}
      {...props}
    />
  );
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-content"
      className={cn("px-(--card-spacing)", className)}
      {...props}
    />
  );
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        "flex items-center rounded-b-xl border-t bg-accent/50 p-(--card-spacing)",
        className,
      )}
      {...props}
    />
  );
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
};
