"use client";

import { toast } from "sonner";

import { deleteCommentAction } from "@/app/(app)/solicitacoes/actions";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { formatDateAtTimeBR } from "@/features/handovers/saoPaulo";
import { cn } from "@/lib/utils";

// A pele de cada tela, em classes inteiras (o Tailwind só lê o que está escrito). Página: 32, padding
// 0 12, Geist 600 13,5, hover em bloco `--danger`. Preview: 28, padding 0 10, 13, só a tinta muda no hover.
// O `leading-[normal]` vem depois do `text-[…]` (o twMerge descarta o `leading` que vem antes de um `text-*`).
const LAYOUT_CLASS = {
  page: "h-8 border-0 px-3 text-[13.5px] leading-[normal] hover:bg-danger hover:text-danger-foreground aria-expanded:bg-danger aria-expanded:text-danger-foreground dark:hover:bg-danger",
  sheet:
    "h-7 px-2.5 text-[13px] leading-[normal] hover:bg-transparent hover:text-danger-foreground aria-expanded:bg-transparent aria-expanded:text-danger-foreground dark:hover:bg-transparent",
} as const;

// Apagar o próprio comentário, com confirmação; o motivo de cancelamento não
// chega aqui (o servidor também recusa). O botão que confirma é o `danger-solid`
// (só Solicitações; o admin segue com o `destructive`).
export function DeleteCommentButton({
  commentId,
  createdAt,
  layout,
}: {
  commentId: string;
  createdAt: Date;
  layout: "page" | "sheet";
}) {
  return (
    <ConfirmDialog
      trigger={
        <Button
          type="button"
          variant="ghost"
          size="xs"
          aria-label={`Apagar comentário de ${formatDateAtTimeBR(createdAt)}`}
          className={cn(
            "font-semibold text-muted-foreground",
            LAYOUT_CLASS[layout],
          )}
        >
          Apagar
        </Button>
      }
      title="Apagar comentário?"
      description="Ele some da solicitação para todos."
      confirmLabel="Apagar comentário"
      confirmVariant="danger-solid"
      onConfirm={async () => {
        const result = await deleteCommentAction({ id: commentId });
        if (result.ok) toast.success("Comentário apagado.");
        return result;
      }}
    />
  );
}
