"use client";

import { useRef, useState } from "react";

import { setItemActiveAction } from "@/app/(app)/admin/itens/actions";
import { ActiveToggleButton } from "@/components/admin/ActiveToggleButton";
import { CadastroDialog } from "@/components/admin/CadastroDialog";
import { ROW_ACTION_CLASS } from "@/components/admin/rowActionStyle";
import { Button } from "@/components/ui/button";
import { splitUnit } from "@/features/admin/itemOptions";
import type { ItemRow } from "@/features/admin/items";

import { ItemForm } from "./ItemForm";

type ItemRowActionsProps = { item: ItemRow };

// As ações da direita de uma linha de item: "Editar" (abre o modal "Editar item" com os valores salvos; a unidade
// vem de `splitUnit`, então uma fora da lista abre em "Outro…" com o texto; fechar sem salvar descarta o digitado
// e o foco volta ao botão) e "Desativar"/"Reativar", que age direto. Os ↑ ↓ são o `ItemMoveControls`.
export function ItemRowActions({ item }: ItemRowActionsProps) {
  const [editing, setEditing] = useState(false);
  const editRef = useRef<HTMLButtonElement>(null);
  const { choice, other } = splitUnit(item.unit);

  return (
    <>
      <Button
        ref={editRef}
        type="button"
        variant="accent"
        size="pill-sm"
        className={ROW_ACTION_CLASS}
        aria-label={`Editar ${item.name}`}
        aria-haspopup="dialog"
        onClick={() => setEditing(true)}
      >
        Editar
      </Button>
      <CadastroDialog
        open={editing}
        onOpenChange={setEditing}
        title="Editar item"
        finalFocus={editRef}
      >
        <ItemForm
          sectorId={item.sectorId}
          initial={{
            id: item.id,
            name: item.name,
            unitChoice: choice,
            unitOther: other,
            kind: item.kind,
          }}
          submitLabel="Salvar alterações"
          onDone={() => setEditing(false)}
        />
      </CadastroDialog>
      <ActiveToggleButton
        appearance="row"
        entity="Item"
        name={item.name}
        active={item.active}
        onToggle={(nextActive) =>
          setItemActiveAction({ id: item.id, active: nextActive })
        }
      />
    </>
  );
}
