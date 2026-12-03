"use client";

import { Info } from "lucide-react";
import type { ReactNode } from "react";

import { DIALOG_LABEL_CLASS } from "@/components/admin/dialogField";
import { SelectField } from "@/components/admin/SelectField";
import { FieldLegend, FieldSet } from "@/components/ui/field";
import { Segmented, type SegmentedOption } from "@/components/ui/segmented";
import type { SectorChoice } from "@/features/admin/sectors";
import { isRole, type Role } from "@/lib/roles";
import { ROLE_OPTIONS } from "./roleOptions";

const ROLE_SEGMENTS: SegmentedOption[] = ROLE_OPTIONS.map((option) => ({
  id: option.value,
  name: option.label,
  label: option.label,
}));

// O "Papel" e o "Setor" dos dois modais da Equipe (Convidar pessoa e Editar pessoa), com os mesmos controles: o
// papel no `Segmented` (Operador, o mais comum, vem primeiro; nunca fica sem marcado), o setor no select do
// modal só para o Operador e, para o Administrador, a nota de que ele vê todos os setores. `sectorId` já vem
// resolvido por quem chama (o setor marcado existe na lista). `noSectorSlot` é o que aparece no lugar do setor
// quando o papel é Operador e não há nenhum setor ativo (o convite explica e leva a Setores); sem ele o select
// aparece vazio e o formulário recusa ao enviar (a edição). `sectorPicker` escolhe o controle do setor: `"native"`
// (o padrão, o `<select>` do aparelho, que a Equipe usa) ou `"popup"` (o `Select` do app, que a Configuração usa).
export function RoleSectorFields({
  role,
  onRoleChange,
  sectors,
  sectorId,
  onSectorChange,
  sectorError,
  disabled = false,
  noSectorSlot,
  sectorPicker = "native",
}: {
  role: Role;
  onRoleChange: (role: Role) => void;
  sectors: readonly SectorChoice[];
  sectorId: string;
  onSectorChange: (sectorId: string) => void;
  sectorError?: string;
  disabled?: boolean;
  noSectorSlot?: ReactNode;
  sectorPicker?: "native" | "popup";
}) {
  return (
    <>
      <FieldSet className="gap-0">
        <FieldLegend variant="label" className={DIALOG_LABEL_CLASS}>
          Papel
        </FieldLegend>
        <Segmented
          label="Papel"
          options={ROLE_SEGMENTS}
          value={role}
          disabled={disabled}
          onValueChange={(id) => {
            if (isRole(id)) onRoleChange(id);
          }}
          // O mesmo trilho do "Tipo" do item: 52 no `accent`, com o item de 44 preenchendo o trilho por dentro.
          className="mt-0.5 h-13 w-full bg-accent"
          itemClassName="max-md:my-0"
        />
      </FieldSet>

      {role === "admin" ? (
        <div className="flex items-start gap-3 rounded-2xl bg-accent px-4 py-3.5 text-[14.5px] leading-[1.45]">
          <Info
            aria-hidden="true"
            strokeWidth={2.2}
            className="mt-px size-[18px] flex-none text-muted-foreground"
          />
          <p>Administradores veem todos os setores.</p>
        </div>
      ) : sectors.length === 0 && noSectorSlot ? (
        noSectorSlot
      ) : (
        <SelectField
          layout="dialog"
          picker={sectorPicker}
          label="Setor"
          value={sectorId}
          onValueChange={onSectorChange}
          options={sectors.map((sector) => ({
            value: sector.id,
            label: sector.name,
          }))}
          error={sectorError}
          disabled={disabled}
        />
      )}
    </>
  );
}
