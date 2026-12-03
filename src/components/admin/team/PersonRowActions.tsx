"use client";

import { useRef, useState } from "react";

import { setPersonActiveAction } from "@/app/(app)/admin/equipe/actions";
import { CadastroDialog } from "@/components/admin/CadastroDialog";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import {
  ROW_ACTION_CLASS,
  ROW_ACTION_DANGER_CLASS,
} from "@/components/admin/rowActionStyle";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { Button } from "@/components/ui/button";
import type { PersonRow } from "@/features/admin/people";
import type { SectorChoice } from "@/features/admin/sectors";
import { cn } from "@/lib/utils";
import { PasswordResetLinkButton } from "./PasswordResetLinkButton";
import { PersonForm } from "./PersonForm";

// As ações de uma linha de pessoa: "Editar" (abre o modal "Editar pessoa", com "{nome} · {e-mail}" de descrição;
// fechar sem salvar descarta o digitado e o foco volta ao botão), "Nova senha" (só da pessoa ativa), "Desativar"
// (abre a confirmação de hoje) e "Reativar" (age direto). O `aria-label` de cada botão leva o nome.
export function PersonRowActions({
  person,
  sectors,
}: {
  person: PersonRow;
  sectors: readonly SectorChoice[];
}) {
  const { pending, run } = useAdminAction();
  const [editing, setEditing] = useState(false);
  const editRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <Button
        ref={editRef}
        type="button"
        variant="accent"
        size="pill-sm"
        className={ROW_ACTION_CLASS}
        aria-label={`Editar ${person.name}`}
        aria-haspopup="dialog"
        onClick={() => setEditing(true)}
      >
        Editar
      </Button>
      <CadastroDialog
        open={editing}
        onOpenChange={setEditing}
        title="Editar pessoa"
        description={`${person.name} · ${person.email}`}
        finalFocus={editRef}
      >
        <PersonForm
          person={person}
          sectors={sectors}
          onDone={() => setEditing(false)}
        />
      </CadastroDialog>

      {person.active && (
        <PasswordResetLinkButton
          personId={person.id}
          personName={person.name}
        />
      )}

      {person.active ? (
        <ConfirmDialog
          trigger={
            <Button
              type="button"
              variant="accent"
              size="pill-sm"
              className={cn(ROW_ACTION_CLASS, ROW_ACTION_DANGER_CLASS)}
              aria-label={`Desativar ${person.name}`}
            >
              Desativar
            </Button>
          }
          title={`Desativar ${person.name}?`}
          description="A pessoa perde o acesso agora e as sessões abertas são encerradas. O histórico dela continua. Você pode reativar depois."
          confirmLabel="Desativar"
          destructive
          onConfirm={() =>
            run(
              () => setPersonActiveAction({ userId: person.id, active: false }),
              { success: "Pessoa desativada.", showError: false },
            )
          }
        />
      ) : (
        <Button
          type="button"
          size="pill-sm"
          className={ROW_ACTION_CLASS}
          aria-label={`Reativar ${person.name}`}
          disabled={pending}
          onClick={() =>
            run(
              () => setPersonActiveAction({ userId: person.id, active: true }),
              { success: "Pessoa reativada." },
            )
          }
        >
          Reativar
        </Button>
      )}
    </>
  );
}
