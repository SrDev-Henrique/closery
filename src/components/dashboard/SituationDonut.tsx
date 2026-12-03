"use client";

/**
 * O donut da situação das passagens (handoff do dashboard, README §2). Substitui o `SpendingRing` do
 * KokonutUI (@dorianbaffier, MIT, https://kokonutui.com), de onde vêm a geometria dos arcos e o
 * `ringSpans`. O giro por arraste saiu (DB-D3): o anel é só leitura, sem ponteiro, sem seleção
 * inicial e sem `role="slider"`; a navegação por teclado é a dos links da legenda.
 *
 * O total vem do servidor (o donut nunca soma as fatias). A legenda é uma lista de links com TODAS as
 * situações, inclusive as zeradas. Hover ou foco numa linha, ou hover num arco, ativa a fatia; sair
 * volta ao repouso. Os arcos são decoração (`aria-hidden`): o que um leitor de tela lê é a legenda e o
 * centro (`<output>`). O React Compiler compila o componente (`bun scripts/rc-check.mjs`).
 */

import Link from "next/link";
import { type ReactNode, useMemo, useState } from "react";
import { ringSpans } from "@/components/dashboard/ringSpans";
import { Card } from "@/components/ui/card";
import { sharePercent } from "@/features/dashboard/format";
import { formatInteger } from "@/lib/numberFormat";
import { cn } from "@/lib/utils";

export type DonutSlice = {
  key: string;
  label: string;
  value: number;
  href: string;
  /** O traço do arco (`stroke-*`, token de cor da situação). */
  strokeClass: string;
  /** A bolinha da legenda (`bg-*`, o mesmo token do traço). */
  dotClass: string;
  /** O rótulo no centro com a fatia ativa (`text-*`, o mesmo token); sem ele, o texto normal. */
  textClass?: string;
  icon?: ReactNode;
};

export type SituationDonutProps = {
  title: string;
  legendLabel: string;
  total: number;
  /** A lista que o total conta: o total também é um link. */
  totalHref: string;
  slices: readonly DonutSlice[];
  emptyText: string;
  className?: string;
};

// A geometria do handoff: 200px de diâmetro, raio 80, traço 20 (28 na fatia ativa), vão de 2,6° entre
// as fatias e 3° no mínimo para uma fatia com valor. O viewBox é o próprio tamanho: 1 unidade = 1px.
const SIZE = 200;
const C = SIZE / 2;
const R = 80;
const STROKE = 20;
const STROKE_ACTIVE = 28;
const GAP = 2.6;
const MIN_SWEEP = 3;

/** Um ponto no anel, com 0° no topo e os ângulos crescendo no sentido horário. */
function polar(deg: number) {
  const rad = (deg * Math.PI) / 180;
  return [C + R * Math.sin(rad), C - R * Math.cos(rad)] as const;
}

function arc(from: number, to: number) {
  const [x0, y0] = polar(from);
  const [x1, y1] = polar(to);
  const large = to - from > 180 ? 1 : 0;
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${R} ${R} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

const TITLE = "font-bold font-heading text-[17px] leading-[normal]";

const TOTAL_LINK =
  "rounded-sm font-medium font-mono text-[13px] text-muted-foreground tabular-nums outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring max-md:inline-flex max-md:min-h-11 max-md:items-center max-md:min-w-11 max-md:justify-end";

// O cartão do dashboard é o `panel` (raio 30); o padding do handoff é 22 nos dois tamanhos (o da
// variante é 26, e 20 abaixo de 860px).
const CARD =
  "[--card-spacing:--spacing(5.5)] max-md:[--card-spacing:--spacing(5.5)]";

// Linha da legenda: alvo de 44px e raio de 16px (o handoff; a escala do projeto não tem um passo igual).
const ROW =
  "flex min-h-11 w-full items-center gap-2.5 rounded-[16px] px-3 py-1 text-left text-sm outline-none transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none";

const CENTER_LABEL =
  "mx-auto mt-1 block max-w-28 font-semibold text-[12.5px] leading-tight";
const CENTER_NOTE =
  "mt-0.5 block font-medium font-mono text-[11.5px] text-muted-foreground leading-[normal] tabular-nums";

/** O título e, à direita, o total: um link para a lista que ele conta. */
function DonutHeader({
  title,
  total,
  totalHref,
}: Pick<SituationDonutProps, "title" | "total" | "totalHref">) {
  const unit = total === 1 ? "passagem" : "passagens";
  return (
    <div className="flex items-baseline justify-between gap-3">
      <p className={TITLE}>{title}</p>
      <Link
        aria-label={`${formatInteger(total)} ${unit}: ver a lista`}
        className={TOTAL_LINK}
        href={totalHref}
      >
        {formatInteger(total)} {unit}
      </Link>
    </div>
  );
}

/**
 * A legenda: um link por situação (todas, inclusive as zeradas), com o número exato. Sem ativa, todas
 * no texto normal; com uma ativa, ela ganha o fundo `accent` e as outras apagam para `muted-foreground`
 * (`accent`, não `muted`: na paleta nova `muted` é o próprio `card` e o destaque sumia).
 */
function DonutLegend({
  legendLabel,
  slices,
  total,
  active,
  onHover,
  onFocus,
  className,
}: {
  legendLabel: string;
  slices: readonly DonutSlice[];
  total: number;
  active: number | null;
  onHover?: (index: number | null) => void;
  onFocus?: (index: number | null) => void;
  className?: string;
}) {
  return (
    <ul
      aria-label={legendLabel}
      className={cn("flex min-w-0 flex-col gap-0.5", className)}
    >
      {slices.map((slice, i) => {
        const percent = sharePercent(slice.value, total);
        return (
          <li key={slice.key}>
            <Link
              aria-label={`${slice.label}: ${formatInteger(slice.value)} (${percent}%)`}
              className={cn(
                ROW,
                active === null && "text-foreground",
                active !== null && i === active && "bg-accent text-foreground",
                active !== null && i !== active && "text-muted-foreground",
              )}
              data-active={i === active ? "true" : undefined}
              href={slice.href}
              onBlur={() => onFocus?.(null)}
              onFocus={() => onFocus?.(i)}
              onMouseEnter={() => onHover?.(i)}
              onMouseLeave={() => onHover?.(null)}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-2.25 shrink-0 rounded-full",
                  slice.dotClass,
                )}
              />
              {slice.icon}
              <span className="line-clamp-2 min-w-0 flex-1 leading-tight">
                {slice.label}
              </span>
              <span className="font-bold font-heading text-foreground tabular-nums">
                {formatInteger(slice.value)}
              </span>
              <span className="w-10 text-right font-mono text-muted-foreground text-xs tabular-nums">
                {percent}%
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Sem total (ou sem nenhuma fatia com valor) não há arco para desenhar. */
export function SituationDonut(props: SituationDonutProps) {
  const { title, legendLabel, total, totalHref, slices, emptyText, className } =
    props;
  if (total <= 0 || slices.every((slice) => slice.value <= 0)) {
    return (
      <Card className={cn(CARD, className)} variant="panel">
        <DonutHeader title={title} total={total} totalHref={totalHref} />
        <p className="text-muted-foreground text-sm">{emptyText}</p>
        <DonutLegend
          active={null}
          legendLabel={legendLabel}
          slices={slices}
          total={total}
        />
      </Card>
    );
  }
  return <DonutBody {...props} />;
}

function DonutBody({
  title,
  legendLabel,
  total,
  totalHref,
  slices,
  className,
}: SituationDonutProps) {
  // Só o que tem valor vira arco; a legenda continua listando todas as situações.
  const spans = useMemo(
    () =>
      ringSpans(
        slices.map((slice) => slice.value),
        total,
        GAP,
        MIN_SWEEP,
      ),
    [slices, total],
  );
  // Duas origens para a mesma fatia ativa: o mouse (linha ou arco) e o foco (linha). O mouse vence;
  // tirar o mouse com o foco ainda numa linha volta para ela, e sem nenhum dos dois é o repouso.
  const [hovered, setHovered] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const active = hovered ?? focused;
  const current = active === null ? undefined : slices[active];
  // A situação zerada também ativa a linha e o centro, mas não tem arco: nesse caso nenhum arco engrossa
  // nem apaga.
  const activeSpan = spans.find((span) => span.index === active);

  return (
    <Card className={cn(CARD, className)} variant="panel">
      <DonutHeader title={title} total={total} totalHref={totalHref} />

      <div className="flex flex-wrap items-center justify-center gap-4.5">
        <div className="relative size-50 flex-none">
          <svg
            aria-hidden="true"
            className="absolute inset-0 size-full"
            viewBox={`0 0 ${SIZE} ${SIZE}`}
          >
            {spans.map((span) => {
              const slice = slices[span.index];
              const isActive = span === activeSpan;
              return (
                // biome-ignore lint/a11y/noStaticElementInteractions: arco decorativo (o svg é aria-hidden); o hover só acende a fatia, e o equivalente por teclado e leitor de tela é a linha da legenda
                <path
                  className={cn(
                    "transition-[stroke-width,opacity] duration-200 ease-out motion-reduce:transition-none",
                    slice.strokeClass,
                    activeSpan && !isActive && "opacity-35",
                  )}
                  d={arc(span.from, span.to)}
                  data-slice={slice.key}
                  fill="none"
                  key={slice.key}
                  onMouseEnter={() => setHovered(span.index)}
                  onMouseLeave={() => setHovered(null)}
                  strokeWidth={isActive ? STROKE_ACTIVE : STROKE}
                />
              );
            })}
          </svg>

          <output
            aria-live="off"
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center"
          >
            {current ? (
              <>
                <span className="block font-black font-heading text-4xl leading-none tracking-[-0.03em] tabular-nums">
                  {formatInteger(current.value)}
                </span>
                <span
                  className={cn(
                    CENTER_LABEL,
                    current.textClass ?? "text-foreground",
                  )}
                >
                  {current.label}
                </span>
                <span className={CENTER_NOTE}>
                  {sharePercent(current.value, total)}% do total
                </span>
              </>
            ) : (
              <>
                <span className="block font-black font-heading text-4xl leading-none tracking-[-0.03em] tabular-nums">
                  {formatInteger(total)}
                </span>
                <span className={cn(CENTER_LABEL, "text-foreground")}>
                  Passagens
                </span>
                <span className={CENTER_NOTE}>no período</span>
              </>
            )}
          </output>
        </div>

        <DonutLegend
          active={active}
          className="grow basis-75"
          legendLabel={legendLabel}
          onFocus={setFocused}
          onHover={setHovered}
          slices={slices}
          total={total}
        />
      </div>
    </Card>
  );
}
