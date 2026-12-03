"use client";

import {
  CadastroCreateDialog,
  type CadastroTrigger,
} from "@/components/admin/CadastroCreateDialog";
import { ITEM_FORM_DEFAULTS } from "@/features/admin/itemOptions";

import { ItemForm } from "./ItemForm";

// O "Novo item" do cabeçalho (`hero`) e o "Criar o primeiro item" do vazio (`empty`): o mesmo modal, que abre no
// setor escolhido nas abas, com os padrões de `ITEM_FORM_DEFAULTS` (nome vazio, unidade "Unidade", tipo Controle:
// só o nome é digitado). O conteúdo desmonta ao fechar, então cada abertura volta aos padrões e fechar sem criar
// descarta o digitado. Fica num componente cliente próprio porque o `children(close)` do modal é uma função, e uma
// função não atravessa a fronteira a partir do `ItemsAdmin` (Server Component). O item novo entra no fim da
// ordem. O nome do setor vai de descrição do modal: o título sozinho não diz em que setor o item será criado.
export function ItemCreateDialog({
  sectorId,
  sectorName,
  trigger = "hero",
}: {
  sectorId: string;
  sectorName: string;
  trigger?: CadastroTrigger;
}) {
  return (
    <CadastroCreateDialog
      title="Novo item"
      description={sectorName}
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
