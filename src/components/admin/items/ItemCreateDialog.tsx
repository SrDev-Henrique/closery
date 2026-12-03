"use client";

import { CadastroCreateDialog } from "@/components/admin/CadastroCreateDialog";
import { ITEM_FORM_DEFAULTS } from "@/features/admin/itemOptions";

import { ItemForm } from "./ItemForm";

// O "Novo item" do cabeçalho (`hero`) e o "Criar o primeiro item" do vazio (`empty`): o mesmo modal, que abre no
// setor escolhido nas abas, com os padrões de `ITEM_FORM_DEFAULTS` (nome vazio, unidade "Unidade", tipo Controle:
// só o nome é digitado). O conteúdo desmonta ao fechar, então cada abertura volta aos padrões e fechar sem criar
// descarta o digitado. Fica num componente cliente próprio porque o `children(close)` do modal é uma função, e uma
// função não atravessa a fronteira a partir do `ItemsAdmin` (Server Component). O item novo entra no fim da ordem.
export function ItemCreateDialog({
  sectorId,
  trigger = "hero",
}: {
  sectorId: string;
  trigger?: "hero" | "empty";
}) {
  return (
    <CadastroCreateDialog
      title="Novo item"
      trigger={trigger}
      label={trigger === "empty" ? "Criar o primeiro item" : undefined}
    >
      {(close) => (
        <ItemForm
          sectorId={sectorId}
          initial={ITEM_FORM_DEFAULTS}
          submitLabel="Criar item"
          onDone={close}
        />
      )}
    </CadastroCreateDialog>
  );
}
