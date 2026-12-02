"use client";

import { unstable_rethrow, useRouter } from "next/navigation";
import { useEffect, useOptimistic, useRef, useTransition } from "react";
import { toast } from "sonner";

import { moveRequestAction } from "@/app/(app)/solicitacoes/actions";
import { dismissUndoToast, showUndoToast } from "@/components/ui/toast-undo";
import {
  type AdminResult,
  fail,
  INTERNAL_ERROR_MESSAGE,
} from "@/features/admin/result";
import { applyMove, toGroupView } from "@/features/requests/boardMove";
import {
  movedToastMessage,
  moveFailedToastMessage,
} from "@/features/requests/messages";
import { isStaleScreenCode } from "@/features/requests/staleScreen";
import { isBoardStatus } from "@/features/requests/status";
import { requestPreview } from "@/features/requests/text";
import type {
  BoardStatus,
  RequestGroup,
  RequestGroupView,
  RequestListItem,
  RequestStatus,
} from "@/features/requests/types";

// Mover pelo Quadro (botão ou arrasto) e pela Lista: o cartão muda de coluna antes da resposta
// (useOptimistic) e volta sozinho quando a transição termina sem sucesso.
// O setOptimistic roda DENTRO da transição, antes do primeiro await.
// Com sucesso o toast tem "Desfazer" (SO-D15): ele move de volta ao status de onde saiu, pelo mesmo caminho
// (a checagem de conflito é a de hoje: se o servidor já mudou de novo, cai no toast de erro e na atualização
// da tela). O movimento do próprio "Desfazer" (`options.undo`) mostra o toast simples, sem outro "Desfazer".
// Uma solicitação fora do Quadro (Cancelada) também fica no toast simples: não há coluna para voltar.
export function useRequestMove<K extends RequestStatus>(
  groups: Readonly<Record<K, RequestGroup>>,
): {
  groups: Record<K, RequestGroupView>;
  move: (
    request: RequestListItem,
    to: BoardStatus,
    options?: { undo?: boolean },
  ) => void;
} {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(
    toGroupView(groups),
    (
      current: Record<K, RequestGroupView>,
      intent: Parameters<typeof applyMove>[1],
    ) => applyMove(current, intent),
  );

  // O "Desfazer" aberto não sobrevive à saída da tela: tocar nele rodaria o mover num hook desmontado.
  const undoToastId = useRef<string | number | null>(null);
  useEffect(
    () => () => {
      if (undoToastId.current !== null) dismissUndoToast(undoToastId.current);
    },
    [],
  );

  function move(
    request: RequestListItem,
    to: BoardStatus,
    options: { undo?: boolean } = {},
  ) {
    const preview = requestPreview(request.description);
    const from = request.status;
    startTransition(async () => {
      setOptimistic({ id: request.id, to, at: new Date() });
      let result: AdminResult<{ status: RequestStatus }>;
      try {
        result = await moveRequestAction({
          id: request.id,
          from,
          to,
        });
      } catch (error) {
        // redirect() e notFound() são exceções do Next: têm de seguir adiante.
        unstable_rethrow(error);
        result = fail("INTERNAL", INTERNAL_ERROR_MESSAGE);
      }
      if (result.ok) {
        const message = movedToastMessage(preview, to);
        if (options.undo === true || !isBoardStatus(from)) {
          toast.success(message);
          return;
        }
        undoToastId.current = showUndoToast({
          message,
          onUndo: () => move({ ...request, status: to }, from, { undo: true }),
        });
        return;
      }
      toast.error(moveFailedToastMessage(preview, result.message));
      if (isStaleScreenCode(result.code)) router.refresh();
    });
  }

  return { groups: optimistic, move };
}
