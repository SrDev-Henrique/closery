"use client";

import {
  CadastroCreateDialog,
  type CadastroTrigger,
} from "@/components/admin/CadastroCreateDialog";
import { SectorCreateForm } from "@/components/admin/sectors/SectorCreateForm";
import type { SectorColor } from "@/features/sectors/colors";

// O "Novo setor" do cabeçalho (`hero`) e o "Criar o primeiro setor" do vazio (`empty`): o mesmo modal, que abre
// com a cor sugerida pelo servidor já marcada. Fica num componente cliente próprio porque o `children(close)` do
// modal é uma função, e uma função não atravessa a fronteira a partir do `SectorsAdmin` (Server Component).
export function SectorCreateDialog({
  suggestedColor,
  trigger = "hero",
}: {
  suggestedColor: SectorColor;
  trigger?: CadastroTrigger;
}) {
  return (
    <CadastroCreateDialog
      title="Novo setor"
      trigger={trigger}
      label={trigger === "empty" ? "Criar o primeiro setor" : undefined}
    >
      {(close) => (
        <SectorCreateForm suggestedColor={suggestedColor} onDone={close} />
      )}
    </CadastroCreateDialog>
  );
}
