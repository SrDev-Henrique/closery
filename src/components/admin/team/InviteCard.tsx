import { Mail } from "lucide-react";

import type { PendingInviteRow } from "@/features/admin/teamInvites";
import { formatDateAtTimeBR } from "@/features/handovers/saoPaulo";
import { SECTOR_COLOR_BG } from "@/features/sectors/colors";
import { cn } from "@/lib/utils";
import { PendingInviteActions } from "./PendingInviteActions";
import { ROLE_LABELS } from "./roleOptions";

// O papel do convite no chip: "Operador · Carga" (com a bolinha do setor) ou "Administrador", que vale para todos
// os setores e não tem bolinha. A regra é a de hoje.
function inviteRoleText(invite: PendingInviteRow): string {
  return invite.role === "admin" || !invite.sectorName
    ? ROLE_LABELS.admin
    : `${ROLE_LABELS.operator} · ${invite.sectorName}`;
}

// O cartão de um convite pendente: o ícone redondo (`info`), o nome de referência (ou "Sem nome de referência" em
// `muted-foreground`) com o chip do papel, "Válido até … · Convidado por …" e o "Cancelar convite", que no
// celular desce para baixo do texto. Servidor: só desenha; o botão é um componente cliente.
export function InviteCard({ invite }: { invite: PendingInviteRow }) {
  const showDot = invite.role === "operator" && invite.sectorColor !== null;

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3.5 rounded-[26px] bg-card py-[18px] pr-[18px] pl-5 text-card-foreground">
      <span
        aria-hidden="true"
        className="grid size-11 flex-none place-items-center rounded-full bg-info text-info-foreground"
      >
        <Mail strokeWidth={2.2} className="size-[19px]" />
      </span>
      <div className="flex min-w-0 flex-1 basis-60 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <span
            className={cn(
              "min-w-0 text-base leading-[normal] font-semibold break-words",
              invite.inviteeLabel === null && "text-muted-foreground",
            )}
          >
            {invite.inviteeLabel ?? "Sem nome de referência"}
          </span>
          <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-accent px-2.5 font-mono text-[11px] leading-[normal] font-medium">
            {showDot && invite.sectorColor && (
              <span
                aria-hidden="true"
                className={cn(
                  "size-[7px] flex-none rounded-full",
                  SECTOR_COLOR_BG[invite.sectorColor],
                )}
              />
            )}
            {inviteRoleText(invite)}
          </span>
        </div>
        <p className="text-[13.5px] leading-[1.4] text-muted-foreground">
          <span>Válido até {formatDateAtTimeBR(invite.expiresAt)}</span>
          {" · "}
          <span>
            {invite.inviterName
              ? `Convidado por ${invite.inviterName}`
              : "Convidado pelo sistema"}
          </span>
        </p>
      </div>
      <PendingInviteActions
        id={invite.id}
        label={invite.inviteeLabel ?? "sem nome"}
      />
    </li>
  );
}
