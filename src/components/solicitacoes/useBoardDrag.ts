"use client";

import { type DragEvent, useEffect, useRef, useState } from "react";

import { moveTargets } from "@/features/requests/status";
import type {
  BoardStatus,
  RequestListItem,
  RequestStatus,
} from "@/features/requests/types";

export type BoardDrag = {
  /** O cartão que se arrasta (marcado no tick seguinte ao dragstart). */
  draggingId: string | null;
  /** A coluna válida sob o cursor. */
  overStatus: BoardStatus | null;
  /** Vai no <li> do cartão: `draggable` e os dois eventos do cartão. */
  cardProps(request: RequestListItem): {
    draggable: true;
    onDragStart(event: DragEvent): void;
    onDragEnd(): void;
  };
  /** Vai na <section> da coluna: os eventos do alvo e o realce em `data-drop`. */
  columnProps(status: BoardStatus): {
    onDragEnter(event: DragEvent): void;
    onDragOver(event: DragEvent): void;
    onDragLeave(event: DragEvent): void;
    onDrop(event: DragEvent): void;
    "data-drop"?: "valid" | "over";
  };
  /** `moveTargets(status do cartão arrastado).includes(status)`; falso sem arrasto. */
  isValidTarget(status: BoardStatus): boolean;
};

const DRAG_TYPE = "text/plain";
const COARSE_POINTER = "(pointer: coarse)";

// Só dentro do dragstart (nunca no render: o servidor não sabe o ponteiro e a hidratação divergiria).
function pointerIsCoarse(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia(COARSE_POINTER).matches
  );
}

// Coluna válida = a de um status em `moveTargets` do status do cartão: as outras duas do Quadro (de Entregue
// dá para voltar a Solicitada ou a Em separação); Cancelada não é coluna, então nunca é alvo.
// O arrasto é o nosso quando carrega o tipo que o `dragstart` grava (arquivo e link de fora não o têm).
function isOurDrag(event: DragEvent): boolean {
  return Array.from(event.dataTransfer.types).includes(DRAG_TYPE);
}

function accepts(from: RequestStatus, to: BoardStatus): boolean {
  return moveTargets(from).includes(to);
}

/**
 * Arrastar e soltar nativo do Quadro (SO-D1, SE-E12). É só um atalho: "Mover para…" continua o caminho de teclado
 * e de toque (WCAG 2.5.7). `onDrop` é o mesmo `move` do `useRequestMove`.
 *
 * A lógica usa uma ref (o cartão que começou o arrasto) e o estado só serve ao realce: o `dragenter` e o
 * `dragover` chegam antes de qualquer renderização. O realce entra num `setTimeout(0)` depois do `dragstart`:
 * mexer no DOM dentro do `dragstart` pode cancelar o arrasto e o navegador fotografaria o cartão já apagado.
 * O cartão sai do DOM no drop otimista (muda de coluna) e o `dragend` pode nunca chegar: o `drop` limpa também.
 */
export function useBoardDrag(
  onDrop: (request: RequestListItem, to: BoardStatus) => void,
): BoardDrag {
  const source = useRef<RequestListItem | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [drag, setDrag] = useState<{
    id: string;
    status: RequestStatus;
  } | null>(null);
  const [over, setOver] = useState<BoardStatus | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    [],
  );

  function clearTimer() {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  }

  function finish() {
    clearTimer();
    source.current = null;
    setDrag(null);
    setOver(null);
  }

  function isValidTarget(status: BoardStatus): boolean {
    return drag !== null && accepts(drag.status, status);
  }

  function dropState(status: BoardStatus): "valid" | "over" | undefined {
    if (over === status) return "over";
    return isValidTarget(status) ? "valid" : undefined;
  }

  return {
    draggingId: drag === null ? null : drag.id,
    overStatus: over,
    isValidTarget,
    cardProps(request) {
      return {
        draggable: true,
        onDragStart(event) {
          if (pointerIsCoarse()) {
            event.preventDefault();
            return;
          }
          // O Firefox só arrasta com um dado gravado.
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData(DRAG_TYPE, request.id);
          clearTimer();
          source.current = request;
          timer.current = setTimeout(() => {
            timer.current = null;
            setDrag({ id: request.id, status: request.status });
          }, 0);
        },
        onDragEnd() {
          finish();
        },
      };
    },
    columnProps(status) {
      const accepting = (event: DragEvent) =>
        source.current !== null &&
        isOurDrag(event) &&
        accepts(source.current.status, status);
      return {
        // `preventDefault` no dragenter e no dragover é o que torna a coluna um alvo; a inválida não o chama
        // (o cursor mostra "proibido" e o drop nem é disparado).
        onDragEnter(event) {
          if (accepting(event)) event.preventDefault();
        },
        onDragOver(event) {
          if (!accepting(event)) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = "move";
          setOver(status);
        },
        // O dragleave também sobe dos filhos: só vale quando o cursor saiu da coluna.
        onDragLeave(event) {
          const next = event.relatedTarget;
          if (next instanceof Node && event.currentTarget.contains(next))
            return;
          setOver((current) => (current === status ? null : current));
        },
        onDrop(event) {
          const request = source.current;
          if (request === null) return;
          // A ref pode estar velha (o cartão saiu do DOM e o dragend não veio): só vale o drop do mesmo id.
          if (
            !isOurDrag(event) ||
            event.dataTransfer.getData(DRAG_TYPE) !== request.id
          ) {
            finish();
            return;
          }
          if (!accepts(request.status, status)) return;
          event.preventDefault();
          finish();
          onDrop(request, status);
        },
        "data-drop": dropState(status),
      };
    },
  };
}
