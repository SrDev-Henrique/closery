"use client";

import { cn } from "cn";
import { useEffect, useRef, useState } from "react";

import { clampHistoryRange } from "@/features/handovers/historyFilters";
import {
  DATE_DEBOUNCE_MS,
  HISTORY_MAX_DAYS,
} from "@/features/handovers/limits";
import { isIsoDate } from "@/features/handovers/saoPaulo";
import { useDebouncedCommit } from "@/hooks/useDebouncedCommit";

/**
 * `YYYY-MM-DD` válida, com ano de 4 dígitos e >= 1000. O Chromium emite 0002, 0020 e 0202 enquanto
 * a pessoa digita o ano; sem um `min` no HTML (PF-E5), é aqui que esses valores intermediários
 * deixam de contar como data.
 */
export function isCompleteIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  if (Number(value.slice(0, 4)) < 1000) return false;
  return isIsoDate(value);
}

const SKINS = {
  pill: {
    group: "flex flex-wrap items-center gap-2.5",
    field:
      "flex h-11 items-center gap-2.5 rounded-full bg-card px-4 focus-within:ring-2 focus-within:ring-ring",
    caption:
      "font-mono text-[11px] leading-[normal] font-medium tracking-[0.06em] text-muted-foreground uppercase",
    input:
      "w-[129px] min-w-0 border-0 bg-transparent p-0 font-heading text-sm leading-[normal] font-bold outline-none",
  },
  card: {
    group: "grid grid-cols-2 gap-2",
    field:
      "flex flex-col gap-1 rounded-[18px] bg-accent px-3.5 py-2.5 focus-within:ring-2 focus-within:ring-ring",
    caption:
      "font-mono text-[11px] leading-[normal] font-medium tracking-[0.06em] text-muted-foreground uppercase",
    input:
      "min-w-0 border-0 bg-transparent p-0 font-heading text-base leading-[normal] font-bold outline-none",
  },
} as const;

const DEFAULT_LABELS = { from: "De", to: "Até" } as const;

/**
 * Intervalo de datas dos filtros: duas datas (`De` e `Até`, ou os `labels` do chamador), na pele
 * `pill` (desktop) ou `card` (folha do celular). As regras de navegação moram aqui, não no
 * consumidor (spec §6.3):
 * - o rascunho local volta a ler a URL quando `from` ou `to` mudam;
 * - a pausa de digitação só navega com as duas datas completas, em ordem e até hoje;
 * - blur e Enter ordenam as pontas, cortam o futuro e a janela de `maxDays` (`clampHistoryRange`;
 *   padrão 93 dias, o de Passagens; `null` = sem janela, o de Solicitações), mostram o resultado
 *   no campo e navegam.
 */
export function DateRangeField({
  from,
  to,
  today,
  skin,
  onRange,
  maxDays = HISTORY_MAX_DAYS,
  labels = DEFAULT_LABELS,
}: {
  from: string;
  to: string;
  today: string;
  skin: "pill" | "card";
  onRange: (from: string, to: string) => void;
  /** Teto de dias do intervalo no blur e no Enter; `null` = sem teto. */
  maxDays?: number | null;
  /** Rótulos dos dois campos (o legend `Intervalo` não muda). */
  labels?: { from: string; to: string };
}) {
  // A URL manda: o padrão do React de ajustar o estado durante o render (sem useEffect e sem
  // remontar o campo, então quem digita não perde o foco).
  const key = `${from}|${to}`;
  const [seen, setSeen] = useState(key);
  const [draftFrom, setDraftFrom] = useState(from);
  const [draftTo, setDraftTo] = useState(to);
  if (seen !== key) {
    setSeen(key);
    setDraftFrom(from);
    setDraftTo(to);
  }

  // O que já foi enviado e a URL ainda não devolveu: evita navegar duas vezes o mesmo intervalo
  // (a pausa depois do blur, por exemplo).
  const sent = useRef<string | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `from` e `to` não são lidos no efeito; a URL mudar é o que libera um novo envio.
  useEffect(() => {
    sent.current = null;
  }, [from, to]);

  function send(nextFrom: string, nextTo: string) {
    const sentKey = `${nextFrom}|${nextTo}`;
    if ((nextFrom === from && nextTo === to) || sent.current === sentKey) {
      return;
    }
    sent.current = sentKey;
    onRange(nextFrom, nextTo);
  }

  const ready =
    isCompleteIsoDate(draftFrom) &&
    isCompleteIsoDate(draftTo) &&
    draftFrom <= draftTo &&
    draftTo <= today;
  const { cancel } = useDebouncedCommit(
    `${draftFrom}|${draftTo}`,
    () => send(draftFrom, draftTo),
    DATE_DEBOUNCE_MS,
    ready && (draftFrom !== from || draftTo !== to),
  );

  function settle() {
    cancel();
    if (!isCompleteIsoDate(draftFrom) || !isCompleteIsoDate(draftTo)) return;
    // Intervalo inteiro no futuro: o campo nunca o manda (o servidor o descartaria e voltaria a 7 dias).
    const next = clampHistoryRange(draftFrom, draftTo, today, maxDays) ?? {
      from: today,
      to: today,
    };
    setDraftFrom(next.from);
    setDraftTo(next.to);
    send(next.from, next.to);
  }

  const skinClasses = SKINS[skin];
  const fields = [
    { key: "from", label: labels.from, value: draftFrom, set: setDraftFrom },
    { key: "to", label: labels.to, value: draftTo, set: setDraftTo },
  ] as const;

  return (
    <fieldset className={skinClasses.group}>
      <legend className="sr-only">Intervalo</legend>
      {fields.map((field) => (
        <label key={field.key} className={skinClasses.field}>
          <span className={skinClasses.caption}>{field.label}</span>
          <input
            type="date"
            value={field.value}
            max={today}
            onChange={(event) => field.set(event.target.value)}
            onBlur={settle}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              settle();
            }}
            className={cn(skinClasses.input)}
          />
        </label>
      ))}
    </fieldset>
  );
}
