"use client";

import { toast } from "sonner";

// Toast com "Desfazer" (D, T13/PD-E5). Dura 7s (WCAG 2.2.1: quem usa teclado ou leitor de tela precisa de
// tempo para chegar ao botão); no hover o próprio sonner pausa o relógio. No foco do botão o toast é
// reemitido com o mesmo `id` e `duration: Infinity` (nunca expira com o foco nele); no blur volta aos 7s.
export const UNDO_TOAST_DURATION = 7000;

let sequence = 0;

export function showUndoToast({
  message,
  onUndo,
  undoLabel = "Desfazer",
}: {
  message: string;
  onUndo: () => void;
  undoLabel?: string;
}): string | number {
  sequence += 1;
  const id = `undo-toast-${sequence}`;
  // O toast saiu (clique em "Desfazer", fim do tempo, arrasto ou `toast.dismiss`): um blur tardio não o recria.
  let settled = false;

  const isActive = () => toast.getToasts().some((entry) => entry.id === id);

  const emit = (duration: number) => {
    toast.success(message, {
      id,
      duration,
      onDismiss: () => {
        settled = true;
      },
      onAutoClose: () => {
        settled = true;
      },
      action: (
        <button
          type="button"
          className="-my-2 -mr-2 h-9 rounded-full px-3 font-heading text-[14px] font-bold underline underline-offset-4 outline-none hover:bg-primary-foreground/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-foreground focus-visible:outline-solid max-md:h-11"
          onClick={undo}
          onFocus={() => hold(true)}
          onBlur={() => hold(false)}
        >
          {undoLabel}
        </button>
      ),
    });
  };

  function hold(holding: boolean) {
    if (settled || !isActive()) return;
    emit(holding ? Number.POSITIVE_INFINITY : UNDO_TOAST_DURATION);
  }

  function undo() {
    if (settled) return;
    settled = true;
    try {
      onUndo();
    } finally {
      toast.dismiss(id);
    }
  }

  emit(UNDO_TOAST_DURATION);
  return id;
}

// Fecha o toast de desfazer por fora (o formulário que o dono desmonta, por exemplo): o "Desfazer" some junto.
export function dismissUndoToast(id: string | number): void {
  toast.dismiss(id);
}
