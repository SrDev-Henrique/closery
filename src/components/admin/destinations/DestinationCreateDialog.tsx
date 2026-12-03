"use client";

import { CadastroCreateDialog } from "@/components/admin/CadastroCreateDialog";
import { DestinationCreateForm } from "@/components/admin/destinations/DestinationCreateForm";

// O "Novo destino" do cabeçalho (`hero`) e o "Criar o primeiro destino" do vazio (`empty`): o mesmo modal.
// Fica num componente cliente próprio porque o `children(close)` do modal é uma função, e uma função não
// atravessa a fronteira a partir do `DestinationsAdmin` (Server Component).
export function DestinationCreateDialog({
  trigger = "hero",
}: {
  trigger?: "hero" | "empty";
}) {
  return (
    <CadastroCreateDialog
      title="Novo destino"
      trigger={trigger}
      label={trigger === "empty" ? "Criar o primeiro destino" : undefined}
    >
      {(close) => <DestinationCreateForm onDone={close} />}
    </CadastroCreateDialog>
  );
}
