"use client";

import { Copy, Share, Trash2 } from "lucide-react";
import { type FormEvent, useId, useRef, useState } from "react";

import { DialogFieldError } from "@/components/admin/dialogField";
import { RoleSectorFields } from "@/components/admin/team/RoleSectorFields";
import { ROLE_LABELS } from "@/components/admin/team/roleOptions";
import { useShareLink } from "@/components/admin/team/useShareLink";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { normalizeName } from "@/features/admin/names";
import { createInviteAction } from "@/features/onboarding/actions";
import type { SetupInvite, SetupSector } from "@/features/onboarding/snapshot";
import { SECTOR_COLOR_BG } from "@/features/sectors/colors";
import type { Role } from "@/lib/roles";
import { cn } from "@/lib/utils";

import { LabeledInput } from "./setupFields";
import { inviteInitial } from "./setupRules";
import { RowIconButton, SetupEmpty } from "./setupUi";
import { EMPTY_INVITES, INVITE_NOTE, REQUIRED_MESSAGES } from "./stepCopy";
import type { SetupRun } from "./useSetupRunner";

/** O link de um convite criado nesta sessão (o banco só guarda o hash: ele não volta depois), e se já foi copiado. */
export type InviteLink = { url: string; copied: boolean };

type StepInvitesProps = {
  sectors: readonly SetupSector[];
  invites: readonly SetupInvite[];
  /** O total de convites pendentes (a lista pode vir cortada). */
  total: number;
  /** Os links guardados na tela, por id de convite. */
  links: Readonly<Record<string, InviteLink>>;
  onLinkCreated: (inviteId: string, url: string) => void;
  onLinkCopied: (inviteId: string) => void;
  onCancel: (invite: SetupInvite) => void;
  run: SetupRun;
};

// Etapa 6: a operação já está salva. O formulário "Novo convite" (nome, papel e setor) e a lista "Convites
// criados". O link só existe na resposta de `createInviteAction`: a tela o guarda para Copiar e Compartilhar.
// Um convite que veio do servidor (depois de recarregar) mostra só o estado e o Cancelar.
export function StepInvites({
  sectors,
  invites,
  total,
  links,
  onLinkCreated,
  onLinkCopied,
  onCancel,
  run,
}: StepInvitesProps) {
  return (
    <div className="flex flex-col gap-4">
      <InviteForm sectors={sectors} run={run} onLinkCreated={onLinkCreated} />

      <section
        aria-labelledby="invites-heading"
        className="flex flex-col gap-3"
      >
        <h2
          id="invites-heading"
          className="flex items-center gap-2 font-heading text-xl font-black tracking-[-0.02em]"
        >
          Convites criados
          <span className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
            {total}
          </span>
        </h2>
        {invites.length === 0 ? (
          <SetupEmpty>{EMPTY_INVITES}</SetupEmpty>
        ) : (
          <ul
            aria-labelledby="invites-heading"
            className="flex flex-col gap-2.5"
          >
            {invites.map((invite) => (
              <InviteRow
                key={invite.id}
                invite={invite}
                link={links[invite.id]}
                onCopied={() => onLinkCopied(invite.id)}
                onCancel={() => onCancel(invite)}
              />
            ))}
          </ul>
        )}
        {total > invites.length && (
          <p className="text-[13.5px] text-muted-foreground">
            Mostrando {invites.length} de {total} convites.
          </p>
        )}
      </section>
    </div>
  );
}

function InviteForm({
  sectors,
  run,
  onLinkCreated,
}: {
  sectors: readonly SetupSector[];
  run: SetupRun;
  onLinkCreated: (inviteId: string, url: string) => void;
}) {
  const uid = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("operator");
  const [sectorId, setSectorId] = useState(sectors[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  // O setor guardado pode ter saído da lista (excluído na Revisão): o select mostra o primeiro, e é ele que vale.
  const effectiveSectorId =
    sectors.find((sector) => sector.id === sectorId)?.id ??
    sectors[0]?.id ??
    "";
  const needsSector = role === "operator";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    if (normalizeName(name) === "") {
      setError(REQUIRED_MESSAGES.invitee);
      nameRef.current?.focus();
      return;
    }
    if (needsSector && effectiveSectorId === "") return;
    setError(null);
    setSending(true);
    const result = await run(
      () =>
        createInviteAction({
          inviteeLabel: name,
          role,
          sectorId: needsSector ? effectiveSectorId : null,
        }),
      { success: "Convite criado.", showError: false },
    );
    setSending(false);
    if (!result.ok) {
      setError(
        result.fieldErrors?.inviteeLabel ??
          result.fieldErrors?.sectorId ??
          result.message,
      );
      return;
    }
    onLinkCreated(result.id, result.url);
    setName("");
    nameRef.current?.focus();
  }

  const errorId = `${uid}-name-error`;

  return (
    <Card variant="panel" className="gap-5">
      <h2 className="font-heading text-xl font-black tracking-[-0.02em]">
        Novo convite
      </h2>
      <form
        onSubmit={submit}
        noValidate
        aria-label="Novo convite"
        data-slot="setup-add-form"
        className="flex flex-col gap-4"
      >
        <div className="grid grid-cols-1 items-start gap-4 @min-[790px]/setup:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <LabeledInput
            label="Nome"
            value={name}
            onChange={(next) => {
              setName(next);
              setError(null);
            }}
            placeholder="Ex.: Carla"
            inputRef={nameRef}
            error={error}
            errorId={errorId}
            showError={false}
          />
          <RoleSectorFields
            role={role}
            onRoleChange={setRole}
            sectors={sectors}
            sectorId={effectiveSectorId}
            onSectorChange={setSectorId}
            sectorPicker="popup"
            disabled={sending}
            noSectorSlot={
              <p className="text-[14.5px] leading-[1.45] text-muted-foreground">
                Cadastre um setor antes de convidar um operador.
              </p>
            }
          />
        </div>
        {error && <DialogFieldError id={errorId}>{error}</DialogFieldError>}
        <Button
          type="submit"
          size="pill-md"
          disabled={sending}
          className="self-start max-md:w-full"
        >
          Criar convite
        </Button>
      </form>
      <p className="text-[13.5px] leading-normal text-muted-foreground">
        {INVITE_NOTE}
      </p>
    </Card>
  );
}

function InviteRow({
  invite,
  link,
  onCopied,
  onCancel,
}: {
  invite: SetupInvite;
  link: InviteLink | undefined;
  onCopied: () => void;
  onCancel: () => void;
}) {
  const who = invite.inviteeLabel ?? "Convite";
  const role = ROLE_LABELS[invite.role];
  const status = link
    ? link.copied
      ? "Link copiado"
      : "Link pronto"
    : "Pendente";

  return (
    <li
      data-slot="invite-row"
      className="flex flex-col gap-3 rounded-3xl bg-card p-4 sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        <span
          aria-hidden="true"
          className={cn(
            "grid size-11 flex-none place-items-center rounded-[14px] font-heading text-lg font-black text-on-pastel",
            invite.sectorColor
              ? SECTOR_COLOR_BG[invite.sectorColor]
              : "bg-accent text-foreground",
          )}
        >
          {inviteInitial(invite.inviteeLabel)}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-heading text-base leading-[1.3] font-bold break-words">
              {who}
            </span>
            <span
              data-slot="invite-status"
              className={cn(
                "rounded-full px-2.5 py-[3px] font-mono text-[11px] leading-4 font-medium tracking-[0.06em] uppercase",
                link?.copied
                  ? "bg-info text-info-foreground"
                  : "bg-accent text-foreground",
              )}
            >
              {status}
            </span>
          </div>
          <span className="text-[13.5px] leading-normal text-muted-foreground">
            {invite.sectorName ? `${role} \u{00b7} ${invite.sectorName}` : role}
          </span>
          {link ? (
            <span
              title={link.url}
              className="truncate font-mono text-[12.5px] leading-normal text-muted-foreground"
            >
              {link.url}
            </span>
          ) : (
            <span className="text-[12.5px] leading-normal text-muted-foreground">
              O link aparece só na criação. Para mandar outro, cancele e crie de
              novo.
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-none gap-2">
        {link && (
          <LinkActions invite={invite} url={link.url} onCopied={onCopied} />
        )}
        <RowIconButton
          label={`Cancelar o convite de ${who}`}
          icon={Trash2}
          tone="danger"
          onClick={onCancel}
        />
      </div>
    </li>
  );
}

function LinkActions({
  invite,
  url,
  onCopied,
}: {
  invite: SetupInvite;
  url: string;
  onCopied: () => void;
}) {
  const who = invite.inviteeLabel ?? "o convite";
  const { canShare, copy, share } = useShareLink({
    url,
    shareTitle: "Convite para o Closery",
    shareText: "Você foi convidado para o Closery.",
  });

  return (
    <>
      <RowIconButton
        label={`Copiar o link de ${who}`}
        icon={Copy}
        onClick={async () => {
          if (await copy()) onCopied();
        }}
      />
      {canShare && (
        <RowIconButton
          label={`Compartilhar o link de ${who}`}
          icon={Share}
          onClick={() => {
            void share();
          }}
        />
      )}
    </>
  );
}
