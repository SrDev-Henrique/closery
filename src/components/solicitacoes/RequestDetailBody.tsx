import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

// O corpo da página da solicitação (SF-E4). Duas colunas só com 940 de área útil
// (`@container/main` do layout do app; a largura nunca é lida em JS): a principal
// (Itens, Comentários) e a lateral sticky (Mudar status, Dados, Linha do tempo).
// Abaixo disso é uma coluna só, na ordem Mudar status, Dados, Itens, Linha do
// tempo, Comentários: os wrappers das colunas viram `display: contents` e o
// `order` de cada cartão põe a ordem. No DOM (e no foco) a coluna principal vem
// primeiro (SC-D11). Classes sempre inteiras: o Tailwind só gera o que lê.
const TITLE_CLASS = {
  main: "font-heading text-[24px] leading-[normal] font-black tracking-[-0.02em]",
  side: "font-heading text-[22px] leading-[normal] font-black tracking-[-0.02em]",
} as const;

// Um cartão `panel` com o conteúdo e a posição no celular. `actions` nulo (sem
// permissão de mover) não desenha o cartão.
function Slot({ order, children }: { order: string; children: ReactNode }) {
  return (
    <Card variant="panel" className={cn("min-w-0 shrink-0", order)}>
      {children}
    </Card>
  );
}

export function RequestDetailBody({
  actions,
  data,
  items,
  timeline,
  comments,
}: {
  actions: ReactNode | null;
  data: ReactNode;
  items: ReactNode;
  timeline: ReactNode;
  comments: ReactNode;
}) {
  return (
    <div
      data-slot="request-detail-body"
      className="flex flex-col gap-3 md:gap-4 @min-[940px]/main:grid @min-[940px]/main:grid-cols-[minmax(0,1fr)_380px] @min-[940px]/main:items-start"
    >
      <div
        data-slot="request-detail-main"
        className="contents @min-[940px]/main:flex @min-[940px]/main:min-w-0 @min-[940px]/main:flex-col @min-[940px]/main:gap-4"
      >
        <Slot order="order-3">{items}</Slot>
        <Slot order="order-5">{comments}</Slot>
      </div>
      <div
        data-slot="request-detail-side"
        className="contents @min-[940px]/main:sticky @min-[940px]/main:top-6 @min-[940px]/main:flex @min-[940px]/main:max-h-[calc(100dvh-48px)] @min-[940px]/main:min-w-0 @min-[940px]/main:flex-col @min-[940px]/main:gap-4 @min-[940px]/main:overflow-y-auto"
      >
        {actions === null ? null : <Slot order="order-1">{actions}</Slot>}
        <Slot order="order-2">{data}</Slot>
        <Slot order="order-4">{timeline}</Slot>
      </div>
    </div>
  );
}

// A fatia de um cartão: região com nome (o `h2`), o título e, opcionalmente, algo à
// direita dele pela linha de base ("N itens"). `main` é o `h2` de 24 da coluna
// principal; `side`, o de 22 da lateral. O gap de 14 é o do cartão `panel`.
export function PanelSection({
  id,
  title,
  size = "side",
  aside,
  className,
  children,
}: {
  id: string;
  title: string;
  size?: "main" | "side";
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const heading = (
    <h2 id={id} className={TITLE_CLASS[size]}>
      {title}
    </h2>
  );
  return (
    <section
      aria-labelledby={id}
      className={cn("flex min-w-0 flex-col gap-3.5", className)}
    >
      {aside === undefined ? (
        heading
      ) : (
        <div className="flex items-baseline justify-between gap-3">
          {heading}
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}
