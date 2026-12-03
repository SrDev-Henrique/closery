"use client";

import { useRef, useState } from "react";

import {
  renameSectorAction,
  setSectorActiveAction,
} from "@/app/(app)/admin/setores/actions";
import { ActiveToggleButton } from "@/components/admin/ActiveToggleButton";
import { CadastroDialog } from "@/components/admin/CadastroDialog";
import { NameForm } from "@/components/admin/NameForm";
import { ROW_ACTION_CLASS } from "@/components/admin/rowActionStyle";
import { SectorColorChoice } from "@/components/admin/sectors/SectorColorChoice";
import { Button } from "@/components/ui/button";
import type { SectorRow } from "@/features/admin/sectors";
import type { SectorColor } from "@/features/sectors/colors";
import { cn } from "@/lib/utils";

// As ações de um setor: "Editar" (abre o modal "Editar setor" com o nome e a cor salvos; fechar sem salvar
// descarta o que foi mexido) e "Desativar"/"Reativar", que age direto. `fill` reparte a largura entre os dois
// botões (o cartão do setor ativo); sem ele, cada um tem a largura do próprio texto (a linha do inativo).
export function SectorRowActions({
  sector,
  fill = false,
}: {
  sector: SectorRow;
  fill?: boolean;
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
        className={cn(ROW_ACTION_CLASS, fill && "flex-1")}
        aria-label={`Editar ${sector.name}`}
        aria-haspopup="dialog"
        onClick={() => setEditing(true)}
      >
        Editar
      </Button>
      <CadastroDialog
        open={editing}
        onOpenChange={setEditing}
        title="Editar setor"
        finalFocus={editRef}
      >
        <SectorEditForm sector={sector} onDone={() => setEditing(false)} />
      </CadastroDialog>
      <ActiveToggleButton
        appearance="row"
        className={fill ? "flex-1" : undefined}
        entity="Setor"
        name={sector.name}
        active={sector.active}
        onToggle={(active) => setSectorActiveAction({ id: sector.id, active })}
      />
    </>
  );
}

// Monta quando o modal abre (o conteúdo do modal desmonta ao fechar), então a cor sempre
// começa na atual do setor e fechar sem salvar descarta a troca.
function SectorEditForm({
  sector,
  onDone,
}: {
  sector: SectorRow;
  onDone: () => void;
}) {
  const [color, setColor] = useState<SectorColor>(sector.color);

  return (
    <NameForm
      entity="setor"
      layout="dialog"
      initialName={sector.name}
      submitLabel="Salvar alterações"
      successMessage="Alterações salvas."
      onSubmit={(name) => renameSectorAction({ id: sector.id, name, color })}
      onDone={onDone}
    >
      <SectorColorChoice defaultValue={sector.color} onValueChange={setColor} />
    </NameForm>
  );
}
