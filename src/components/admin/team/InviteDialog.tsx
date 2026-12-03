"use client";

import { UserPlus } from "lucide-react";
import { useState } from "react";

import {
  CadastroCreateDialog,
  type CadastroTrigger,
} from "@/components/admin/CadastroCreateDialog";
import type { SectorChoice } from "@/features/admin/sectors";
import { type CreatedInvite, InviteForm } from "./InviteForm";

// O "Convidar pessoa" do cabeçalho (`hero`, na `action` do `PageHero`, e `hero-mobile`, nos `children` dele, para
// o celular): o botão com o `UserPlus` e o modal de duas fases, que é o formulário e, depois de gerar, o link do
// convite. O título muda de "Convidar pessoa" para "Convite gerado" com a fase, por isso o `created` mora aqui e
// não no formulário; ele volta ao começo a cada abertura (e não ao fechar, para a saída do modal não piscar o
// formulário). O link aparece uma vez só: com ele na tela o modal fica `locked`, e clicar fora ou Esc não o
// fecham; só o X, e o "Gerar outro convite", que volta ao formulário. O mesmo vale entre o "Gerar convite" e a
// resposta do servidor (`pending`, que o formulário avisa): o convite já pode existir lá, e fechar agora perderia
// o link; se o servidor recusar, `pending` volta a `false` e o modal volta a fechar por clique fora. Cliente
// próprio porque o `children(close)` do modal é uma função e não atravessa a fronteira a partir do `TeamAdmin`
// (Server Component).
export function InviteDialog({
  sectors,
  trigger = "hero",
}: {
  sectors: readonly SectorChoice[];
  trigger?: CadastroTrigger;
}) {
  const [created, setCreated] = useState<CreatedInvite | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <CadastroCreateDialog
      title={created ? "Convite gerado" : "Convidar pessoa"}
      label="Convidar pessoa"
      icon={UserPlus}
      trigger={trigger}
      locked={created !== null || pending}
      onOpenChange={(open) => {
        if (open) setCreated(null);
      }}
    >
      {() => (
        <InviteForm
          sectors={sectors}
          created={created}
          onCreated={setCreated}
          onReset={() => setCreated(null)}
          onPendingChange={setPending}
        />
      )}
    </CadastroCreateDialog>
  );
}
