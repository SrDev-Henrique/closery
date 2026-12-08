"use client";

import { Laptop, LogOut, Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import {
  revokeOtherSessionsAction,
  revokeSessionAction,
} from "@/app/(app)/conta/actions";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  othersRevokedToast,
  PROTECTED_SESSIONS_MESSAGE,
  SESSION_REVOKED_TOAST,
} from "@/features/sessions/messages";
import type {
  ActiveSessionRow,
  ActiveSessions as ActiveSessionsData,
} from "@/features/sessions/types";
import { pluralize } from "@/lib/plural";

// O texto auxiliar do cartão (a explicação, a nota da demonstração): 14,5px em `muted-foreground`.
const NOTE_CLASS =
  "text-[14.5px] leading-normal text-pretty text-muted-foreground";

// "Sessões ativas" da Conta: os aparelhos em que a conta da pessoa está aberta, com o "Encerrar" de cada um e o
// "Encerrar as outras sessões". A lista vem do servidor (`loadActiveSessions`, o `lastAccess` já formatado) e as
// duas ações revalidam o app: depois de `ok` a página renderiza de novo com a lista nova, sem `router.refresh()`.
// Sem `canRevoke` (a conta compartilhada da demonstração) os botões somem e entra a nota. A sessão atual nunca
// tem "Encerrar": para ela existe o "Sair" do cartão ao lado.
export function ActiveSessions({ sessions, canRevoke }: ActiveSessionsData) {
  const hasOthers = sessions.some((session) => !session.current);

  return (
    <section aria-labelledby="active-sessions-title">
      <Card variant="panel" className="min-w-0">
        <div className="flex items-baseline justify-between gap-3">
          <h2
            id="active-sessions-title"
            className="font-heading text-[24px] leading-[normal] font-black tracking-[-0.02em]"
          >
            Sessões ativas
          </h2>
          <span className="font-mono text-[13px] leading-[normal] font-medium text-muted-foreground">
            {pluralize(sessions.length, "sessão", "sessões")}
          </span>
        </div>
        <p className={NOTE_CLASS}>
          Os aparelhos em que sua conta está aberta.
          {canRevoke ? " Encerre o que você não reconhece." : ""}
        </p>

        {sessions.length > 0 && (
          <ul className="flex flex-col gap-2">
            {sessions.map((session) => (
              <SessionItem
                key={session.id}
                session={session}
                canRevoke={canRevoke}
              />
            ))}
          </ul>
        )}

        {!canRevoke ? (
          <p className={NOTE_CLASS}>{PROTECTED_SESSIONS_MESSAGE}</p>
        ) : hasOthers ? (
          <RevokeOthersButton />
        ) : (
          <p className="text-sm leading-normal text-muted-foreground">
            Só este aparelho está conectado.
          </p>
        )}
      </Card>
    </section>
  );
}

// Uma linha, com a mesma estrutura da passkey: o círculo de 40px com o ícone do tipo de aparelho, o nome (com o
// chip na atual), o meta em mono e, à direita, o "Encerrar". O IP some quando a sessão não o guardou.
function SessionItem({
  session,
  canRevoke,
}: {
  session: ActiveSessionRow;
  canRevoke: boolean;
}) {
  const router = useRouter();
  const { id, label, kind, ip, lastAccess, current } = session;
  const Icon = kind === "mobile" ? Smartphone : Laptop;

  return (
    <li className="flex items-center gap-3.5 rounded-[22px] bg-accent py-3 pr-2.5 pl-3.5">
      <span
        aria-hidden="true"
        className="grid size-10 flex-none place-items-center rounded-full bg-card"
      >
        <Icon className="size-[18px]" strokeWidth={2.2} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="max-w-full truncate text-[15px] leading-[normal] font-semibold">
            {label}
          </span>
          {current && (
            <Badge
              variant="success"
              size="sm"
              className="font-mono text-[11px] leading-[normal] font-medium"
            >
              Este aparelho
            </Badge>
          )}
        </span>
        <span className="font-mono text-[12px] leading-[normal] font-medium text-muted-foreground [overflow-wrap:anywhere]">
          {lastAccess} · {ip ? `IP ${ip}` : "IP não registrado"}
        </span>
      </div>
      {canRevoke && !current && (
        <ConfirmDialog
          trigger={
            <Button
              type="button"
              variant="ghost"
              size="pill-sm"
              aria-label={`Encerrar sessão de ${label}, ${lastAccess}`}
              className="h-10 flex-none px-3.5 text-muted-foreground hover:bg-danger hover:text-danger-foreground aria-expanded:bg-danger aria-expanded:text-danger-foreground max-[859px]:h-11 dark:hover:bg-danger"
            >
              Encerrar
            </Button>
          }
          title="Encerrar esta sessão?"
          description={`${label} sai da sua conta e vai precisar entrar de novo.`}
          confirmLabel="Encerrar sessão"
          confirmVariant="danger-solid"
          onConfirm={async () => {
            const result = await revokeSessionAction({ sessionId: id });
            if (result.ok) toast.success(SESSION_REVOKED_TOAST);
            // A lista da tela ficou velha (outra aba já encerrou a sessão, ou ela venceu): a action só revalida
            // em sucesso, então a linha sairia da tela só ao recarregar. Atualiza aqui; o diálogo some com ela.
            else if (result.code === "NOT_FOUND") router.refresh();
            return result;
          }}
        />
      )}
    </li>
  );
}

// 46px, `danger-soft`, só ocupa o que o texto pede no desktop e a largura toda no celular.
function RevokeOthersButton() {
  return (
    <ConfirmDialog
      trigger={
        <Button
          type="button"
          variant="danger-soft"
          size="pill"
          className="h-[46px] w-fit pr-5 pl-4 text-[14.5px] max-md:w-full [&_svg:not([class*='size-'])]:size-4"
        >
          <LogOut aria-hidden="true" strokeWidth={2.2} />
          Encerrar as outras sessões
        </Button>
      }
      title="Encerrar as outras sessões?"
      description="Os outros aparelhos saem da sua conta e vão precisar entrar de novo. Este continua conectado."
      confirmLabel="Encerrar sessões"
      confirmVariant="danger-solid"
      onConfirm={async () => {
        const result = await revokeOtherSessionsAction();
        if (result.ok) toast.success(othersRevokedToast(result.count));
        return result;
      }}
    />
  );
}
