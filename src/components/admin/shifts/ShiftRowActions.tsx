"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";

import {
  moveShiftAction,
  setShiftActiveAction,
} from "@/app/(app)/admin/turnos/actions";
import { ActiveToggleButton } from "@/components/admin/ActiveToggleButton";
import { CadastroDialog } from "@/components/admin/CadastroDialog";
import { MoveButtons } from "@/components/admin/MoveButtons";
import { ROW_ACTION_CLASS } from "@/components/admin/rowActionStyle";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { Button } from "@/components/ui/button";
import { formatOverlapWarning } from "@/features/admin/shiftRules";
import type { ShiftRow } from "@/features/admin/shifts";

import { ShiftForm } from "./ShiftForm";

type ShiftRowActionsProps = { shift: ShiftRow };

// As ações da linha: ↑ ↓ (como antes, também no inativo), "Editar" (abre o modal "Editar turno" com os valores salvos;
// fechar sem salvar descarta o digitado) e "Desativar"/"Reativar", que age direto. Reativar mostra os avisos de
// sobreposição em toast, como antes.
export function ShiftRowActions({ shift }: ShiftRowActionsProps) {
  const { pending, run } = useAdminAction();
  const [editing, setEditing] = useState(false);
  const editRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <MoveButtons
        label={shift.name}
        canMoveUp={shift.canMoveUp}
        canMoveDown={shift.canMoveDown}
        pending={pending}
        onMove={(direction) =>
          run(() => moveShiftAction({ id: shift.id, direction }))
        }
      />
      <Button
        ref={editRef}
        type="button"
        variant="accent"
        size="pill-sm"
        className={ROW_ACTION_CLASS}
        aria-label={`Editar ${shift.name}`}
        aria-haspopup="dialog"
        onClick={() => setEditing(true)}
      >
        Editar
      </Button>
      <CadastroDialog
        open={editing}
        onOpenChange={setEditing}
        title="Editar turno"
        finalFocus={editRef}
      >
        <ShiftForm
          sectorId={shift.sectorId}
          initial={{
            id: shift.id,
            name: shift.name,
            startsAt: shift.startsAt,
            endsAt: shift.endsAt,
          }}
          submitLabel="Salvar alterações"
          onDone={() => setEditing(false)}
        />
      </CadastroDialog>
      <ActiveToggleButton
        appearance="row"
        entity="Turno"
        name={shift.name}
        active={shift.active}
        onToggle={async (nextActive) => {
          const result = await setShiftActiveAction({
            id: shift.id,
            active: nextActive,
          });
          if (result.ok) {
            for (const warning of result.warnings.slice(0, 3)) {
              toast.warning(formatOverlapWarning(warning));
            }
          }
          return result;
        }}
      />
    </>
  );
}
