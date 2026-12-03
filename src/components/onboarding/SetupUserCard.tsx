"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { UserAvatar } from "@/components/app-shell/UserAvatar";
import { authFormError } from "@/components/auth/authFormError";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { authClient } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

type SetupUserCardProps = {
  name: string;
  email: string;
  avatarSrc: string;
  /** Troca o fundo onde o cartão cai sobre outro `card` (a folha de etapas do celular). */
  className?: string;
};

// A pessoa no pé da barra lateral: o avatar, o nome, o e-mail e o "Sair". A tela de Configuração não tem o
// shell (nem o menu da sidebar), então a saída precisa estar aqui: quem entrou com a conta errada não pode
// ficar preso numa tela sem saída. O erro de sair vira toast (o botão é só de ícone: não há onde escrevê-lo).
export function SetupUserCard({
  name,
  email,
  avatarSrc,
  className,
}: SetupUserCardProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function signOut() {
    if (pending) return;
    setPending(true);
    try {
      const { error } = await authClient.signOut();
      if (error) {
        toast.error(authFormError(null).message);
        setPending(false);
        return;
      }
      router.push("/entrar");
      router.refresh();
    } catch {
      toast.error(authFormError(null).message);
      setPending(false);
    }
  }

  return (
    <div
      data-slot="setup-user-card"
      className={cn(
        "flex items-center gap-3 rounded-3xl bg-card p-3",
        className,
      )}
    >
      <UserAvatar src={avatarSrc} size={44} tilt={-4} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-heading text-[15px] leading-[1.3] font-bold">
          {name}
        </span>
        <span className="truncate text-[13px] leading-normal text-muted-foreground">
          {email}
        </span>
      </div>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              type="button"
              variant="danger-soft"
              size="icon-pill"
              aria-label="Sair"
              disabled={pending}
              onClick={signOut}
              className="size-10 flex-none"
            />
          }
        >
          <LogOut aria-hidden="true" strokeWidth={2.2} className="size-4" />
        </TooltipTrigger>
        <TooltipContent>Sair</TooltipContent>
      </Tooltip>
    </div>
  );
}
