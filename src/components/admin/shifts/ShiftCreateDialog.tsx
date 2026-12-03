"use client";

import { CadastroCreateDialog } from "@/components/admin/CadastroCreateDialog";
import type { ShiftFormDefaults } from "@/features/admin/shifts";

import { ShiftForm } from "./ShiftForm";

// O "Novo turno" do cabeçalho (`hero`) e o "Criar o primeiro turno" do vazio (`empty`): o mesmo modal, que
// abre no setor escolhido nas abas, com o nome e os horários sugeridos por `getShiftFormDefaults` (o formulário
// nunca começa em branco). O conteúdo desmonta ao fechar, então cada abertura pega os padrões que a página
// revalidada trouxe. Fica num componente cliente próprio porque o `children(close)` do modal é uma função, e
// uma função não atravessa a fronteira a partir do `ShiftsAdmin` (Server Component).
export function ShiftCreateDialog({
  sectorId,
  defaults,
  trigger = "hero",
}: {
  sectorId: string;
  defaults: ShiftFormDefaults;
  trigger?: "hero" | "empty";
}) {
  return (
    <CadastroCreateDialog
      title="Novo turno"
      trigger={trigger}
      label={trigger === "empty" ? "Criar o primeiro turno" : undefined}
    >
      {(close) => (
        <ShiftForm
          sectorId={sectorId}
          initial={defaults}
          submitLabel="Criar turno"
          onDone={close}
        />
      )}
    </CadastroCreateDialog>
  );
}
