"use client";

import { useRef, useState } from "react";

import { createPasswordResetLinkAction } from "@/app/(app)/admin/equipe/actions";
import { CadastroDialog } from "@/components/admin/CadastroDialog";
import { ROW_ACTION_CLASS } from "@/components/admin/rowActionStyle";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { Button } from "@/components/ui/button";
import { formatDateAtTimeBR } from "@/features/handovers/saoPaulo";
import { LinkShareBlock } from "./LinkShareBlock";

type ResetLink = { url: string; expiresAt: Date };

// Um clique gera o link e já mostra: o admin só precisa copiar ou compartilhar
// e mandar. O link aparece uma vez (o banco guarda só o hash); fechar o diálogo
// o descarta e gerar outro invalida o anterior. Por isso o modal é `locked`:
// clicar fora ou Esc não o fecham (um toque ao lado perderia o link); só o X.
export function PasswordResetLinkButton({
  personId,
  personName,
}: {
  personId: string;
  personName: string;
}) {
  const { pending, run } = useAdminAction();
  const [link, setLink] = useState<ResetLink | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  async function generate() {
    const result = await run(() =>
      createPasswordResetLinkAction({ userId: personId }),
    );
    if (result.ok) setLink({ url: result.url, expiresAt: result.expiresAt });
  }

  return (
    <>
      <Button
        ref={buttonRef}
        type="button"
        variant="accent"
        size="pill-sm"
        className={ROW_ACTION_CLASS}
        disabled={pending}
        aria-label={`Gerar link de nova senha para ${personName}`}
        aria-haspopup="dialog"
        onClick={generate}
      >
        Nova senha
      </Button>
      <CadastroDialog
        open={link !== null}
        onOpenChange={(open) => {
          if (!open) setLink(null);
        }}
        title="Link de nova senha"
        description={personName}
        finalFocus={buttonRef}
        locked
      >
        {link && (
          <LinkShareBlock
            url={link.url}
            fieldLabel="Link para copiar"
            note={`Válido até ${formatDateAtTimeBR(link.expiresAt)}, uma vez só. Quem abrir o link troca a senha e todos os acessos abertos dessa pessoa são encerrados. O link aparece só agora: se perder, gere outro (o anterior deixa de valer).`}
            shareTitle="Nova senha do Closery"
            shareText="Abra este link para criar uma senha nova no Closery."
          />
        )}
      </CadastroDialog>
    </>
  );
}
