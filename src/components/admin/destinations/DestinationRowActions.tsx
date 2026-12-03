"use client";

import { useRef, useState } from "react";

import {
  renameDestinationAction,
  setDestinationActiveAction,
} from "@/app/(app)/admin/destinos/actions";
import { ActiveToggleButton } from "@/components/admin/ActiveToggleButton";
import { CadastroDialog } from "@/components/admin/CadastroDialog";
import { DESTINATION_FORM_PROPS } from "@/components/admin/destinations/destinationForm";
import { NameForm } from "@/components/admin/NameForm";
import { ROW_ACTION_CLASS } from "@/components/admin/rowActionStyle";
import { Button } from "@/components/ui/button";
import type { DestinationRow } from "@/features/admin/destinations";

// As ações da linha: "Editar" (abre o modal "Editar destino" com o nome salvo; fechar sem salvar descarta o
// que foi digitado) e "Desativar"/"Reativar", que age direto.
export function DestinationRowActions({
  destination,
}: {
  destination: DestinationRow;
}) {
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
        aria-label={`Editar ${destination.name}`}
        aria-haspopup="dialog"
        onClick={() => setEditing(true)}
      >
        Editar
      </Button>
      <CadastroDialog
        open={editing}
        onOpenChange={setEditing}
        title="Editar destino"
        finalFocus={editRef}
      >
        <NameForm
          {...DESTINATION_FORM_PROPS}
          initialName={destination.name}
          submitLabel="Salvar alterações"
          successMessage="Alterações salvas."
          onSubmit={(name) =>
            renameDestinationAction({ id: destination.id, name })
          }
          onDone={() => setEditing(false)}
        />
      </CadastroDialog>
      <ActiveToggleButton
        appearance="row"
        entity="Destino"
        name={destination.name}
        active={destination.active}
        onToggle={(active) =>
          setDestinationActiveAction({ id: destination.id, active })
        }
      />
    </>
  );
}
