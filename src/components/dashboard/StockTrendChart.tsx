"use client";

import Link from "next/link";
import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";

import type { StockLastCount, StockPoint } from "@/features/dashboard/types";
import { formatDateBR } from "@/features/handovers/saoPaulo";
import { formatInteger } from "@/lib/numberFormat";
import { cn } from "@/lib/utils";

/** A última contagem do item, com o link da passagem dela (montado no servidor). */
export type StockChartLast = Omit<StockLastCount, "handoverId"> & {
  href: string;
};

export type StockTrendChartProps = {
  /** O nome do item: dá nome ao gráfico e à tabela. */
  label: string;
  unit: string;
  points: readonly StockPoint[];
  /** A média exata das contagens do período (do SQL); `null` quando nenhum dia foi contado. */
  average: number | null;
  last: StockChartLast | null;
  /** A última contagem é de antes do período (o gráfico não tem nenhum dia contado). */
  beforePeriod: boolean;
};

/** dd/mm, a partir do texto ISO (nunca passa por Date). */
const shortDate = (isoDate: string) => formatDateBR(isoDate).slice(0, 5);

const clamp = (value: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, value));

/** Acima de 14 dias as barras ficam mais finas: o vão e o raio encolhem. */
const DENSE_DAYS = 14;
const GAP = { loose: "gap-2", dense: "gap-0.75" } as const;
// Classes LITERAIS: o Tailwind só gera o CSS do que aparece escrito inteiro.
const BAR_SHAPE = {
  loose: "rounded-t-[8px] rounded-b-[3px]",
  dense: "rounded-t-[4px] rounded-b-[2px]",
} as const;
/** O dia sem contagem: um traço, nunca uma barra, e a linha não liga os dias. */
const EMPTY_DAY = "rounded-[2px] bg-border";

/** As setas leem um dia por vez; Home e End vão para o primeiro e o último. */
function keyTarget(key: string, from: number, last: number): number | null {
  switch (key) {
    case "ArrowLeft":
    case "ArrowDown":
      return clamp(from - 1, 0, last);
    case "ArrowRight":
    case "ArrowUp":
      return clamp(from + 1, 0, last);
    case "Home":
      return 0;
    case "End":
      return last;
    default:
      return null;
  }
}

/** O índice da última contagem do período (o dia a que o número grande se refere), ou -1. */
function lastCountedIndex(points: readonly StockPoint[]): number {
  for (let i = points.length - 1; i >= 0; i--) {
    if (points[i].quantity !== null) {
      return i;
    }
  }
  return -1;
}

/**
 * O estoque de um item: a última contagem (o número grande, link da passagem dela) e a evolução no
 * período, uma barra por dia. O dia sem contagem é um traço; a média das contagens é a linha tracejada
 * com a pílula "Média N". Ler um dia (mouse, toque, setas, Home, End, Esc) troca o número e a legenda
 * pelos do dia: por isso o número, a legenda e o gráfico moram no mesmo componente. Os números chegam
 * prontos do servidor (a média sai do SQL); aqui só se escolhe o que mostrar. A tabela `sr-only` traz
 * o valor exato de cada dia.
 *
 * Tudo é HTML e CSS (sem biblioteca de gráfico e sem `useId`): o servidor manda o gráfico pronto e a
 * hidratação não gera id nenhum (`e2e/hydration.spec.ts`).
 */
export function StockTrendChart({
  label,
  unit,
  points,
  average,
  last,
  beforePeriod,
}: StockTrendChartProps) {
  // O dia sob o ponteiro ou o teclado; `null` é o repouso (a última contagem).
  const [cursor, setCursor] = useState<number | null>(null);
  const chartRef = useRef<HTMLDivElement>(null);

  const days = points.length;
  const lastDay = days - 1;
  const resting = lastCountedIndex(points);
  const counted = resting >= 0;
  const read = cursor === null ? null : (points[cursor] ?? null);
  const shownUnit = last?.unit ?? unit;

  const indexAt = (clientX: number) => {
    const rect = chartRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) {
      return lastDay;
    }
    return clamp(
      Math.floor(((clientX - rect.left) / rect.width) * days),
      0,
      lastDay,
    );
  };

  // O mouse lê ao passar; o toque lê enquanto o dedo está na tela.
  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    setCursor(indexAt(event.clientX));
  };
  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") {
      setCursor(indexAt(event.clientX));
    }
  };
  const release = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") {
      setCursor(null);
    }
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      setCursor(null);
      return;
    }
    const target = keyTarget(event.key, cursor ?? lastDay, lastDay);
    if (target === null) {
      return;
    }
    event.preventDefault();
    setCursor(target);
  };

  const bigNumber = read
    ? read.quantity === null
      ? "—"
      : formatInteger(read.quantity)
    : last
      ? formatInteger(last.quantity)
      : "";
  const caption = read
    ? `${formatDateBR(read.date)}${read.quantity === null ? " · sem contagem" : ""}`
    : last
      ? `Contado em ${formatDateBR(last.operationalDate)}, ${last.shiftName}${beforePeriod ? " · antes do período" : ""}`
      : "";
  const valueText = read
    ? `${formatDateBR(read.date)}: ${
        read.quantity === null
          ? "sem contagem"
          : `${formatInteger(read.quantity)} ${shownUnit}`
      }`
    : last
      ? `Última contagem: ${formatInteger(last.quantity)} ${shownUnit}`
      : "";

  const values = points.flatMap((point) =>
    point.quantity === null ? [] : [point.quantity],
  );
  // A escala vai de 0 ao maior valor contado (Math.max escolhe, não soma).
  const max = Math.max(1, ...values);
  const density = days > DENSE_DAYS ? "dense" : "loose";
  const active = cursor ?? resting;

  return (
    <>
      {last ? (
        <>
          {read ? (
            <p className="mt-3 flex w-fit items-baseline gap-2">
              <span className="font-black font-heading text-[46px] leading-none tracking-[-0.035em] tabular-nums">
                {bigNumber}
              </span>{" "}
              <span className="text-base text-muted-foreground">
                {shownUnit}
              </span>
            </p>
          ) : (
            <Link
              className="mt-3 flex w-fit items-baseline gap-2 underline-offset-4 hover:underline max-md:min-h-11"
              href={last.href}
            >
              <span className="font-black font-heading text-[46px] leading-none tracking-[-0.035em] tabular-nums">
                {bigNumber}
              </span>{" "}
              <span className="text-base text-muted-foreground">
                {shownUnit}
              </span>
            </Link>
          )}
          <p className="mt-2 text-[13.5px] text-muted-foreground">{caption}</p>
        </>
      ) : (
        <p className="mt-3 text-muted-foreground text-sm">Sem contagem</p>
      )}

      {counted ? (
        <div className="mt-5">
          <div
            aria-label={`${label} por dia, ${days} dias. Use as setas para ler cada dia.`}
            aria-valuemax={days}
            aria-valuemin={1}
            aria-valuenow={cursor === null ? days : cursor + 1}
            aria-valuetext={valueText}
            className={cn(
              "relative flex h-33 cursor-crosshair touch-pan-y items-end rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background",
              GAP[density],
            )}
            onBlur={() => setCursor(null)}
            onKeyDown={handleKeyDown}
            onPointerCancel={release}
            onPointerDown={handlePointerDown}
            onPointerLeave={() => setCursor(null)}
            onPointerMove={handlePointerMove}
            onPointerUp={release}
            ref={chartRef}
            role="slider"
            tabIndex={0}
          >
            {points.map((point, i) => (
              <span
                aria-hidden
                className={cn(
                  "min-w-0 flex-1 transition-colors duration-150 ease-out motion-reduce:transition-none",
                  point.quantity === null
                    ? EMPTY_DAY
                    : cn(
                        BAR_SHAPE[density],
                        i === active ? "bg-foreground" : "bg-bar",
                      ),
                )}
                key={point.date}
                style={{
                  height:
                    point.quantity === null
                      ? "3px"
                      : `${Math.max(4, (point.quantity / max) * 100)}%`,
                }}
              />
            ))}
            {average === null ? null : (
              <>
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 border-muted-foreground/70 border-t-[1.5px] border-dashed"
                  style={{ bottom: `${clamp((average / max) * 100, 0, 100)}%` }}
                />
                <span
                  aria-hidden
                  className="pointer-events-none absolute right-0 mb-1 rounded-full bg-accent px-2 py-0.5 font-medium font-mono text-[11px] text-muted-foreground leading-[normal] tabular-nums"
                  style={{ bottom: `${clamp((average / max) * 100, 0, 100)}%` }}
                >
                  {`Média ${formatInteger(Math.round(average))}`}
                </span>
              </>
            )}
          </div>
          <div
            aria-hidden
            className="mt-2.5 flex justify-between gap-2.5 font-medium font-mono text-[11.5px] text-muted-foreground leading-[normal] tabular-nums"
          >
            <span>{shortDate(points[0].date)}</span>
            {days > 1 ? <span>{shortDate(points[lastDay].date)}</span> : null}
          </div>
        </div>
      ) : (
        <p className="mt-5 text-muted-foreground text-sm">
          Sem contagem no período.
        </p>
      )}

      {counted ? (
        <>
          <table className="sr-only">
            <caption>{label} por dia</caption>
            <thead>
              <tr>
                <th scope="col">Dia</th>
                <th scope="col">Contagem ({unit})</th>
              </tr>
            </thead>
            <tbody>
              {points.map((point) => (
                <tr key={point.date}>
                  <th scope="row">{formatDateBR(point.date)}</th>
                  <td>
                    {point.quantity === null
                      ? "sem contagem"
                      : formatInteger(point.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {average === null ? null : (
            <p className="sr-only">
              {`Média das contagens do período: ${formatInteger(Math.round(average))} ${unit}.`}
            </p>
          )}
        </>
      ) : null}
    </>
  );
}
