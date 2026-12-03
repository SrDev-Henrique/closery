"use client";

import { type FormEvent, useState } from "react";

import { updatePersonAction } from "@/app/(app)/admin/equipe/actions";
import { DialogFieldError } from "@/components/admin/dialogField";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { Button } from "@/components/ui/button";
import type { PersonRow } from "@/features/admin/people";
import type { FieldErrors } from "@/features/admin/result";
import { firstFieldErrors, updatePersonSchema } from "@/features/admin/schemas";
import type { SectorChoice } from "@/features/admin/sectors";
import type { Role } from "@/lib/roles";
import { RoleSectorFields } from "./RoleSectorFields";

// O corpo do modal "Editar pessoa": o papel e o setor, com os mesmos controles do convite, e o botão de largura
// inteira. Nunca em branco: quem já tem setor ativo o mantém; senão, o primeiro da lista.
export function PersonForm({
  person,
  sectors,
  onDone,
}: {
  person: PersonRow;
  sectors: readonly SectorChoice[];
  onDone: () => void;
}) {
  const { pending, run } = useAdminAction();
  const [role, setRole] = useState<Role>(person.role);
  const [sectorId, setSectorId] = useState(
    sectors.some((sector) => sector.id === person.sectorId)
      ? (person.sectorId ?? "")
      : (sectors[0]?.id ?? ""),
  );
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError(null);

    const values = {
      userId: person.id,
      role,
      sectorId: role === "operator" && sectorId !== "" ? sectorId : null,
    };
    const parsed = updatePersonSchema.safeParse(values);
    if (!parsed.success) {
      setFieldErrors(firstFieldErrors(parsed.error));
      return;
    }
    setFieldErrors({});

    const result = await run(() => updatePersonAction(values), {
      success: "Alterações salvas.",
      showError: false,
    });
    if (result.ok) {
      onDone();
      return;
    }
    setFieldErrors(result.fieldErrors ?? {});
    // Erro de um campo já aparece no campo; o resto vai no pé do formulário.
    if (!result.fieldErrors?.sectorId) {
      setFormError(result.message);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-[22px]"
    >
      <RoleSectorFields
        role={role}
        onRoleChange={setRole}
        sectors={sectors}
        sectorId={sectorId}
        onSectorChange={setSectorId}
        sectorError={fieldErrors.sectorId}
        disabled={pending}
      />

      {formError && <DialogFieldError>{formError}</DialogFieldError>}

      <Button
        type="submit"
        size="pill-lg"
        className="w-full"
        disabled={pending}
      >
        Salvar alterações
      </Button>
    </form>
  );
}
