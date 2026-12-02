"use client";

import { CircleX } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { moveRequestAction } from "@/app/(app)/solicitacoes/actions";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { Button } from "@/components/ui/button";
import {
  movedToastMessage,
  moveFailedToastMessage,
} from "@/features/requests/messages";
import { isStaleScreenCode } from "@/features/requests/staleScreen";
import { moveTargets } from "@/features/requests/status";
import { requestPreview } from "@/features/requests/text";
import type { BoardStatus } from "@/features/requests/types";
import type { RequestStatus } from "@/lib/requestStatuses";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

import { CancelReasonForm } from "./CancelReasonForm";
import { CancelRequestDialog } from "./CancelRequestDialog";
import { MoveStatusButton } from "./MoveStatusButton";

// O gatilho do diálogo no formato do botão de mover da página (README #5 §2): 52 no mínimo, largura
// toda, ícone e texto à esquerda, 6px a mais em cima (o gap de 8 vira 14). Classes inteiras no texto.
const PAGE_CANCEL_CLASS =
  "mt-1.5 h-auto min-h-[52px] w-full justify-start gap-2.5 pr-[18px] pl-4 text-[15px]";
// Abaixo de 860 os botões do preview ocupam a largura toda (T7, spec §2.4).
const SHEET_BUTTON_CLASS = "max-md:w-full";

// "Mudar status" no detalhe: um botão por status alvo (na cor do destino) e,
// separado, "Cancelar solicitação" (pede o motivo). A pele vem da prop `layout`
// (SF-E1): a página empilha botões de 52 e cancela por diálogo; o preview usa
// botões de 44 e troca os botões pelo formulário do motivo, no próprio painel.
export function RequestStatusActions({
  requestId,
  status,
  description,
  canCancel,
  layout,
}: {
  requestId: string;
  status: RequestStatus;
  description: string;
  canCancel: boolean;
  layout: "page" | "sheet";
}) {
  const router = useRouter();
  const reduceMotion = usePrefersReducedMotion();
  const { pending, run } = useAdminAction();
  const preview = requestPreview(description);

  // Só o preview: o bloco do motivo. O formulário fica montado e escondido enquanto o bloco está
  // fechado, para o texto sobreviver ao primeiro Esc (SF-E24); a `key` o remonta (texto limpo)
  // depois de um cancelamento concluído.
  const [cancelOpen, setCancelOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [cancelPending, setCancelPending] = useState(false);
  const open = cancelOpen && canCancel;
  const rootRef = useRef<HTMLDivElement>(null);
  const blockRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);

  async function move(to: BoardStatus) {
    const result = await run(
      () => moveRequestAction({ id: requestId, from: status, to }),
      { showError: false, success: movedToastMessage(preview, to) },
    );
    if (result.ok) {
      // O selo novo está no topo da página (SC-D6, SF-E12); o preview não rola.
      if (layout === "page") {
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      }
      return;
    }
    toast.error(moveFailedToastMessage(preview, result.message));
    if (isStaleScreenCode(result.code)) router.refresh();
  }

  function finishCancel() {
    setCancelOpen(false);
    setFormKey((key) => key + 1);
  }

  // O foco vai para o motivo ao abrir e volta ao "Cancelar solicitação" ao fechar.
  useEffect(() => {
    if (layout !== "sheet") return;
    if (open) {
      blockRef.current?.querySelector("textarea")?.focus();
    } else if (wasOpen.current) {
      rootRef.current
        ?.querySelector<HTMLButtonElement>("[data-cancel-trigger]")
        ?.focus();
    }
    wasOpen.current = open;
  }, [layout, open]);

  // O primeiro Esc com o bloco aberto fecha só o bloco. O Base UI fecha o painel por um `keydown` de
  // BOLHA no document; este ouvinte de CAPTURA roda antes e, ao parar a propagação, o painel não vê
  // a tecla. O Esc que nasce em outro diálogo (o "Apagar comentário?" aninhado) é dele: ignora.
  useEffect(() => {
    if (layout !== "sheet" || !open) return;
    function closeBlockOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.isComposing) return;
      const target = event.target instanceof Element ? event.target : null;
      const panel = blockRef.current?.closest('[role="dialog"]') ?? null;
      const origin = target?.closest('[role="dialog"]') ?? null;
      if (origin !== panel && target !== document.body) return;
      event.stopPropagation();
      if (cancelPending) return;
      setCancelOpen(false);
    }
    document.addEventListener("keydown", closeBlockOnEscape, true);
    return () => {
      document.removeEventListener("keydown", closeBlockOnEscape, true);
    };
  }, [layout, open, cancelPending]);

  if (layout === "page") {
    return (
      <div className="flex flex-col gap-2">
        {moveTargets(status).map((to) => (
          <MoveStatusButton
            key={to}
            to={to}
            size="page"
            disabled={pending}
            onClick={() => move(to)}
          />
        ))}
        {canCancel && (
          <CancelRequestDialog
            requestId={requestId}
            from={status}
            disabled={pending}
            triggerClassName={PAGE_CANCEL_CLASS}
          />
        )}
      </div>
    );
  }

  return (
    <div ref={rootRef}>
      {!open && (
        <div className="flex flex-wrap gap-2 max-md:flex-col">
          {moveTargets(status).map((to) => (
            <MoveStatusButton
              key={to}
              to={to}
              size="sheet"
              className={SHEET_BUTTON_CLASS}
              disabled={pending}
              onClick={() => move(to)}
            />
          ))}
          {canCancel && (
            <Button
              type="button"
              variant="danger-soft"
              size="pill-sm"
              data-cancel-trigger
              className={`gap-2 pl-3.5 ${SHEET_BUTTON_CLASS}`}
              disabled={pending}
              onClick={() => setCancelOpen(true)}
            >
              <CircleX aria-hidden="true" />
              Cancelar solicitação
            </Button>
          )}
        </div>
      )}
      {canCancel && (
        <div ref={blockRef} hidden={!open}>
          <CancelReasonForm
            key={formKey}
            requestId={requestId}
            from={status}
            layout="inline"
            onDone={finishCancel}
            onCancel={() => setCancelOpen(false)}
            onPendingChange={setCancelPending}
          />
        </div>
      )}
    </div>
  );
}
