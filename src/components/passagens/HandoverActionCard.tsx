import type { ReactNode } from "react";

import { FieldError } from "@/components/ui/field";
import type { SavedMark } from "@/features/handovers/types";

import { AutosaveIndicator } from "./AutosaveIndicator";
import type { AutosaveStatus } from "./useHandoverAutosave";

// O cartão de ação do rail (raio 28, padding 24, gap 14): o autosave completo, o erro do envio, o botão
// (ou os botões) e a ajuda. Quem usa passa os botões prontos: o rascunho põe "Entregar turno", a
// edição põe "Ver resumo".
export function HandoverActionCard({
  status,
  lastSaved,
  onRetry,
  error,
  children,
  hint,
}: {
  status: AutosaveStatus;
  lastSaved: SavedMark | null;
  onRetry: () => void;
  error: string | null;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <div className="flex flex-col gap-3.5 rounded-[28px] bg-card p-6">
      <AutosaveIndicator
        status={status}
        lastSaved={lastSaved}
        onRetry={onRetry}
      />
      {error && <FieldError>{error}</FieldError>}
      {children}
      {hint && (
        <p className="text-[13px] leading-[1.45] text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}
