import {
  CheckCheck,
  Clock,
  LogIn,
  type LucideIcon,
  Search,
  X,
} from "lucide-react";
import Link from "next/link";
import { AuthSingleColumn } from "@/components/auth/AuthColumns";
import { AuthHero } from "@/components/auth/AuthHero";
import { authButtonClass } from "@/components/auth/authButton";
import { Card } from "@/components/ui/card";
import {
  INVITE_UNAVAILABLE_HINT,
  INVITE_UNAVAILABLE_TITLE,
  type InviteUnavailableReason,
  inviteUnavailableMessage,
} from "@/features/invites/inviteMessages";

// O ícone do tile muda pelo motivo: relógio (expirou), duplo visto (já usado), X (cancelado) e lupa (não
// achou). É só visual: o motivo está escrito logo abaixo.
const REASON_ICON: Record<InviteUnavailableReason, LucideIcon> = {
  expired: Clock,
  used: CheckCheck,
  cancelled: X,
  not_found: Search,
};

// Convite que não vale mais: coluna única com o tile, o título, o motivo seguido da orientação (esmaecida)
// e o cartão "Já tem conta?" com a saída para Entrar. Servidor, sem estado.
export function InviteUnavailable({
  reason,
}: {
  reason: InviteUnavailableReason;
}) {
  const Icon = REASON_ICON[reason];

  return (
    <AuthSingleColumn>
      <div className="flex flex-col items-start gap-5">
        <span
          aria-hidden="true"
          className="grid size-16 -rotate-4 place-items-center rounded-3xl bg-card"
        >
          <Icon strokeWidth={2.2} className="size-[26px]" />
        </span>
        <AuthHero
          title={INVITE_UNAVAILABLE_TITLE}
          className="gap-3.5"
          titleClassName="min-[960px]:text-[64px]"
          lead={
            <>
              {inviteUnavailableMessage(reason)}{" "}
              <span className="text-muted-foreground">
                {INVITE_UNAVAILABLE_HINT}
              </span>
            </>
          }
          leadClassName="max-w-none text-[17px] leading-[1.5] text-foreground min-[760px]:text-xl"
        />
      </div>
      <Card
        variant="panel"
        className="flex-row flex-wrap items-center justify-between gap-3.5 py-[18px] pr-[18px] pl-[26px] max-[760px]:pl-[22px]"
      >
        <p className="font-heading text-lg leading-[normal] font-bold">
          Já tem conta?
        </p>
        <Link
          href="/entrar"
          className={authButtonClass(
            "primary",
            "h-[50px] gap-2 pr-[22px] pl-[18px] text-[15px] max-[760px]:flex-[1_1_100%]",
          )}
        >
          <LogIn aria-hidden="true" className="size-[17px]" />
          Entrar
        </Link>
      </Card>
    </AuthSingleColumn>
  );
}
