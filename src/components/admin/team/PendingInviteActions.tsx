"use client";

import { cancelInviteAction } from "@/app/(app)/admin/equipe/actions";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import {
  ROW_ACTION_CLASS,
  ROW_ACTION_DANGER_CLASS,
} from "@/components/admin/rowActionStyle";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// "Cancelar convite" do cartão do convite pendente: `accent` com a tinta `danger-foreground` (a mesma do
// "Desativar" das linhas) que abre a confirmação de hoje.
export function PendingInviteActions({
  id,
  label,
}: {
  id: string;
  label: string;
}) {
  const { run } = useAdminAction();

  return (
    <ConfirmDialog
      trigger={
        <Button
          type="button"
          variant="accent"
          size="pill-sm"
          className={cn(ROW_ACTION_CLASS, ROW_ACTION_DANGER_CLASS)}
          aria-label={`Cancelar convite ${label}`}
        >
          Cancelar convite
        </Button>
      }
      title="Cancelar convite?"
      description="O link deixa de funcionar. Não dá para desfazer."
      confirmLabel="Cancelar convite"
      destructive
      onConfirm={() =>
        run(() => cancelInviteAction({ id }), {
          success: "Convite cancelado.",
          showError: false,
        })
      }
    />
  );
}
