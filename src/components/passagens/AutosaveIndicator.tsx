"use client";

import { Check, Loader2, Save, TriangleAlert } from "lucide-react";

import { formatTimeBR } from "@/features/handovers/saoPaulo";
import type { SavedMark } from "@/features/handovers/types";
import type { AutosaveStatus } from "./useHandoverAutosave";

// Estado do salvamento automático, sempre em texto (nunca só cor). O contêiner
// (<output>, papel status) é uma região viva fixa: o leitor de tela anuncia só o que muda.
export function AutosaveIndicator({
  status,
  lastSaved,
  onRetry,
}: {
  status: AutosaveStatus;
  lastSaved: SavedMark | null;
  onRetry: () => void;
}) {
  return (
    <output
      aria-live="polite"
      className="flex flex-wrap items-center gap-2 text-[14px] text-muted-foreground"
    >
      {status.kind === "saving" && (
        <>
          <Loader2 aria-hidden="true" className="size-4 animate-spin" />
          <span>Salvando…</span>
        </>
      )}
      {status.kind === "saved" && (
        <>
          <Check aria-hidden="true" className="size-4" />
          <span>Salvo às {formatTimeBR(status.at)}</span>
        </>
      )}
      {status.kind === "idle" && (
        <>
          <Save aria-hidden="true" className="size-4" />
          {lastSaved ? (
            <span>
              Último salvamento às {formatTimeBR(lastSaved.at)} por{" "}
              {lastSaved.byName}
            </span>
          ) : (
            <span>Nada salvo ainda.</span>
          )}
        </>
      )}
      {status.kind === "error" && (
        <>
          <TriangleAlert
            aria-hidden="true"
            className="size-4 text-destructive"
          />
          <span className="font-medium text-destructive">Não salvo.</span>
          <span>{status.message}</span>
          <button
            type="button"
            className="h-10 rounded-full bg-destructive/15 px-4 font-heading text-[14px] leading-[normal] font-bold text-destructive outline-none transition-colors hover:bg-destructive/20 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-destructive max-md:h-11"
            onClick={onRetry}
          >
            Tentar de novo
          </button>
        </>
      )}
    </output>
  );
}
