"use client";

import { cn } from "cn";
import { Check, Loader2, RotateCw, Save, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatTimeBR } from "@/features/handovers/saoPaulo";
import type { SavedMark } from "@/features/handovers/types";
import type { AutosaveStatus } from "./useHandoverAutosave";

type AutosaveIndicatorProps = {
  status: AutosaveStatus;
  lastSaved: SavedMark | null;
  onRetry: () => void;
  // `full` é o do cartão de ação (14px, ícone de 16, "Tentar de novo" abaixo); `compact` é o da barra
  // fixa (13.5px, uma linha com ellipsis, o erro vira o próprio botão).
  variant?: "full" | "compact";
};

// Estado do salvamento automático, sempre em texto (nunca só cor). O contêiner
// (<output>, papel status) é uma região viva fixa: o leitor de tela anuncia só o que muda.
export function AutosaveIndicator({
  status,
  lastSaved,
  onRetry,
  variant = "full",
}: AutosaveIndicatorProps) {
  if (variant === "compact") {
    return (
      <CompactStatus status={status} lastSaved={lastSaved} onRetry={onRetry} />
    );
  }

  const failed = status.kind === "error";
  return (
    <>
      <output
        aria-live="polite"
        className={cn(
          "flex flex-wrap items-center gap-2 text-[14px] leading-[normal] text-muted-foreground",
          failed && "text-destructive",
        )}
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
            <TriangleAlert aria-hidden="true" className="size-4" />
            <span className="font-bold">Não salvo.</span>
            <span>{status.message}</span>
          </>
        )}
      </output>
      {failed && (
        <Button
          type="button"
          variant="danger-soft"
          className="h-10 self-start px-4 font-heading text-[14px] leading-[normal] font-bold max-md:h-11"
          onClick={onRetry}
        >
          Tentar de novo
        </Button>
      )}
    </>
  );
}

// A barra fixa tem uma linha só: ícone (só salvando e salvo), texto com ellipsis, e no erro o botão
// "Não salvo · Tentar de novo" no lugar do texto. A mensagem real do erro fica `sr-only` dentro da região
// viva: quem usa leitor de tela ouve o motivo sem a barra crescer.
function CompactStatus({
  status,
  lastSaved,
  onRetry,
}: Pick<AutosaveIndicatorProps, "status" | "lastSaved" | "onRetry">) {
  return (
    <output
      aria-live="polite"
      className="flex min-w-0 flex-1 items-center gap-2 text-[13.5px] leading-[normal] text-muted-foreground"
    >
      {status.kind === "saving" && (
        <>
          <Loader2
            aria-hidden="true"
            className="size-[15px] shrink-0 animate-spin"
          />
          <span className="truncate">Salvando…</span>
        </>
      )}
      {status.kind === "saved" && (
        <>
          <Check aria-hidden="true" className="size-[15px] shrink-0" />
          <span className="truncate">Salvo às {formatTimeBR(status.at)}</span>
        </>
      )}
      {status.kind === "idle" && (
        <span className="truncate">
          {lastSaved
            ? `Salvo às ${formatTimeBR(lastSaved.at)} por ${lastSaved.byName}`
            : "Nada salvo ainda."}
        </span>
      )}
      {status.kind === "error" && (
        <>
          <Button
            type="button"
            variant="danger-soft"
            className="h-[34px] shrink-0 gap-1.5 px-3 text-[13px] leading-[normal] font-bold max-md:h-11"
            onClick={onRetry}
          >
            <RotateCw aria-hidden="true" className="size-[13px]" />
            Não salvo · Tentar de novo
          </Button>
          <span className="sr-only">{status.message}</span>
        </>
      )}
    </output>
  );
}
