import { TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

import type { SavedMark } from "@/features/handovers/types";

import { AutosaveIndicator } from "./AutosaveIndicator";
import type { AutosaveStatus } from "./useHandoverAutosave";

// A pílula da barra fixa (abaixo de 1080 de área útil): o status curto do autosave à esquerda e os
// botões à direita. O `sticky`, o `bottom`, o `z-index` e o esconder a partir de 1080 são do `RailLayout`
// (região `bar`); aqui só o desenho: pílula `--menu`, padding `8px 8px 8px 18px`, `--shadow-bar`.
// `status` nulo = sem autosave (a correção com motivo): só os botões, à direita.
// O erro do envio (a mensagem do servidor ou "Há alterações sem salvar...") aparece como um alerta acima
// da pílula: no celular o rail está escondido, e sem isto a falha ficaria invisível.
export function HandoverStickyBar({
  status,
  lastSaved,
  onRetry,
  error = null,
  children,
}: {
  status: AutosaveStatus | null;
  lastSaved: SavedMark | null;
  onRetry: () => void;
  error?: string | null;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[20px] bg-menu px-4 py-3 text-[14px] leading-[normal] text-foreground shadow-bar"
        >
          <TriangleAlert
            aria-hidden="true"
            className="mt-px size-4 shrink-0 text-destructive"
          />
          <span>{error}</span>
        </div>
      )}
      <div className="flex items-center gap-3 rounded-full bg-menu py-2 pr-2 pl-[18px] shadow-bar">
        {status !== null && (
          <AutosaveIndicator
            variant="compact"
            status={status}
            lastSaved={lastSaved}
            onRetry={onRetry}
          />
        )}
        <div className="ml-auto flex shrink-0 items-center gap-3">
          {children}
        </div>
      </div>
    </div>
  );
}
