"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";

import { createInviteAction } from "@/app/(app)/admin/equipe/actions";
import {
  DIALOG_FIELD_CLASS,
  DIALOG_HINT_CLASS,
  DIALOG_INPUT_CLASS,
  DIALOG_LABEL_CLASS,
  DialogFieldError,
} from "@/components/admin/dialogField";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { FieldErrors } from "@/features/admin/result";
import { createInviteSchema, firstFieldErrors } from "@/features/admin/schemas";
import type { SectorChoice } from "@/features/admin/sectors";
import { formatDateAtTimeBR } from "@/features/handovers/saoPaulo";
import { SECTOR_COLOR_BG, type SectorColor } from "@/features/sectors/colors";
import type { Role } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { LinkShareBlock } from "./LinkShareBlock";
import { RoleSectorFields } from "./RoleSectorFields";
import { ROLE_LABELS } from "./roleOptions";

// O convite recém-gerado: o link (que só aparece agora), a validade e o resumo do que foi pedido ("Operador ·
// Carga · Eva"), com a cor do setor para a bolinha do resumo.
export type CreatedInvite = {
  url: string;
  expiresAt: Date;
  summary: string;
  sectorColor: SectorColor | null;
};

const RENDERED_FIELDS = ["inviteeLabel", "sectorId"] as const;

function hasRenderedFieldError(errors: FieldErrors | undefined): boolean {
  return RENDERED_FIELDS.some((field) => Boolean(errors?.[field]));
}

// O corpo do modal "Convidar pessoa", nas duas fases: o formulário (nome de referência opcional, papel e setor) e,
// depois de gerar, o link para copiar ou compartilhar. Quem guarda o `created` é o `InviteDialog`, porque o título
// do modal muda com a fase; o resto do estado (nome, papel, setor, erros) é daqui e sobrevive à fase do link, então
// "Gerar outro convite" limpa só o nome e mantém papel e setor. Nunca em branco: papel Operador e o primeiro setor.
// `onPendingChange` avisa o `InviteDialog` do envio em andamento: entre o clique e a resposta o convite já pode
// existir no servidor, então o modal não pode fechar por clique fora ou Esc (o link se perderia). Ao desmontar
// (o X fecha o modal no meio do envio) avisa `false`, para a próxima abertura não nascer travada.
export function InviteForm({
  sectors,
  created,
  onCreated,
  onReset,
  onPendingChange,
}: {
  sectors: readonly SectorChoice[];
  created: CreatedInvite | null;
  onCreated: (invite: CreatedInvite) => void;
  onReset: () => void;
  onPendingChange?: (pending: boolean) => void;
}) {
  const uid = useId();
  const { pending, run } = useAdminAction();
  useEffect(() => {
    onPendingChange?.(pending);
  }, [pending, onPendingChange]);
  useEffect(() => () => onPendingChange?.(false), [onPendingChange]);
  const [label, setLabel] = useState("");
  const [role, setRole] = useState<Role>("operator");
  const [sectorId, setSectorId] = useState(sectors[0]?.id ?? "");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  // Depois de "Gerar outro convite" o campo volta a existir: o foco volta a ele
  // (o foco estava no bloco do link, que acabou de sumir).
  const labelRef = useRef<HTMLInputElement>(null);
  const [refocusLabel, setRefocusLabel] = useState(false);
  useEffect(() => {
    if (created === null && refocusLabel) {
      labelRef.current?.focus();
      setRefocusLabel(false);
    }
  }, [created, refocusLabel]);

  // O setor guardado pode ter saído da lista (desativado, ou a lista chegou
  // depois): o select mostra o primeiro, então é ele que vale e que se envia.
  const chosenSector = sectors.find((sector) => sector.id === sectorId);
  const effectiveSector = chosenSector ?? sectors[0];
  const effectiveSectorId = effectiveSector?.id ?? "";
  const needsSector = role === "operator";
  const noSector = needsSector && sectors.length === 0;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || noSector) return;
    setFormError(null);

    const values = {
      inviteeLabel: label,
      role,
      sectorId:
        needsSector && effectiveSectorId !== "" ? effectiveSectorId : null,
    };
    const parsed = createInviteSchema.safeParse(values);
    if (!parsed.success) {
      setFieldErrors(firstFieldErrors(parsed.error));
      return;
    }
    setFieldErrors({});

    const result = await run(() => createInviteAction(values), {
      success: "Convite gerado.",
      showError: false,
    });
    if (result.ok) {
      const sector = needsSector ? effectiveSector : undefined;
      onCreated({
        url: result.url,
        expiresAt: result.expiresAt,
        summary: [ROLE_LABELS[role], sector?.name, label.trim() || undefined]
          .filter(Boolean)
          .join(" · "),
        sectorColor: sector?.color ?? null,
      });
      return;
    }
    setFieldErrors(result.fieldErrors ?? {});
    // Só some do pé se o erro caiu num campo que este formulário desenha.
    if (!hasRenderedFieldError(result.fieldErrors)) {
      setFormError(result.message);
    }
  }

  function handleReset() {
    setRefocusLabel(true);
    setLabel("");
    setFieldErrors({});
    setFormError(null);
    onReset();
  }

  if (created) {
    return (
      <div className="flex min-w-0 flex-col gap-4">
        <p className="inline-flex h-[30px] w-fit max-w-full min-w-0 items-center gap-2 rounded-full bg-accent px-3 font-mono text-xs leading-[normal] font-medium">
          {created.sectorColor && (
            <span
              aria-hidden="true"
              className={cn(
                "size-[7px] flex-none rounded-full",
                SECTOR_COLOR_BG[created.sectorColor],
              )}
            />
          )}
          <span className="min-w-0 truncate">{created.summary}</span>
        </p>
        <LinkShareBlock
          url={created.url}
          fieldLabel="Link do convite"
          note={`Válido até ${formatDateAtTimeBR(created.expiresAt)}. O link aparece só agora: se perder, cancele o convite e gere outro.`}
          shareTitle="Convite para o Closery"
          shareText="Você foi convidado para o Closery."
          autoFocusCopy
        >
          <Button
            type="button"
            variant="outline"
            size="pill-md"
            className="w-full border"
            onClick={handleReset}
          >
            Gerar outro convite
          </Button>
        </LinkShareBlock>
      </div>
    );
  }

  const labelError = fieldErrors.inviteeLabel;
  const hintId = `${uid}-label-hint`;
  const errorId = `${uid}-label-error`;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-[22px]"
    >
      <Field
        data-invalid={labelError ? true : undefined}
        className={DIALOG_FIELD_CLASS}
      >
        <FieldLabel htmlFor={`${uid}-label`} className={DIALOG_LABEL_CLASS}>
          Nome de referência{" "}
          <span className="font-normal text-muted-foreground">(opcional)</span>
        </FieldLabel>
        <Input
          id={`${uid}-label`}
          ref={labelRef}
          variant="surface"
          className={DIALOG_INPUT_CLASS}
          value={label}
          disabled={pending}
          autoComplete="off"
          placeholder="Ex.: Eva, turno da noite"
          aria-invalid={labelError ? true : undefined}
          aria-describedby={labelError ? `${errorId} ${hintId}` : hintId}
          onChange={(event) => setLabel(event.target.value)}
        />
        {labelError && (
          <DialogFieldError id={errorId}>{labelError}</DialogFieldError>
        )}
        <p id={hintId} className={DIALOG_HINT_CLASS}>
          Só para você reconhecer o convite na lista.
        </p>
      </Field>

      <RoleSectorFields
        role={role}
        onRoleChange={setRole}
        sectors={sectors}
        sectorId={effectiveSectorId}
        onSectorChange={setSectorId}
        sectorError={fieldErrors.sectorId}
        disabled={pending}
        noSectorSlot={
          <div className="flex flex-col items-start gap-3">
            <p className="text-[14.5px] leading-[1.45] text-muted-foreground">
              Cadastre um setor antes de convidar um operador.
            </p>
            <Link
              href="/admin/setores"
              className={buttonVariants({ variant: "accent", size: "pill-sm" })}
            >
              Ir para Setores
            </Link>
          </div>
        }
      />

      {formError && <DialogFieldError>{formError}</DialogFieldError>}

      {!noSector && (
        <Button
          type="submit"
          size="pill-lg"
          className="w-full"
          disabled={pending}
        >
          Gerar convite
        </Button>
      )}
    </form>
  );
}
