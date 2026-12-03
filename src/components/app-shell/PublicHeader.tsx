import { cn } from "cn";
import type { ReactNode } from "react";

import { ThemeSwitch } from "@/components/app-shell/ThemeSwitch";

// Cabeçalho das telas públicas, fora do shell (sem sidebar): Entrar, Redefinir senha, Convite, a Privacidade e,
// fora do app, a página de erro. 76px, sem borda: a marca à esquerda (Satoshi 900, 26px) e o
// switch de tema do app à direita (o mesmo `ThemeSwitch` do `AppHeader`: não depende do `SidebarProvider`,
// só do `TooltipProvider` do RootLayout). O padding horizontal é 40px e 16px no celular; "celular" aqui é
// o VIEWPORT abaixo de 760px (corte do handoff do acesso, não o `md` de 860 do shell). Servidor: o
// `ThemeSwitch` é o único filho client.
//
// `action` é um controle extra do lado direito, ANTES do switch (a Privacidade põe o "Voltar" ali), a 8px
// dele. Sem `action` o cabeçalho é o de sempre.
export function PublicHeader({
  className,
  action,
}: {
  className?: string;
  action?: ReactNode;
}) {
  return (
    <header
      className={cn(
        "flex h-[76px] shrink-0 items-center justify-between gap-3 px-10 max-[760px]:px-4",
        className,
      )}
    >
      <span className="font-heading text-[26px] leading-none font-black tracking-[-0.03em]">
        Closery
      </span>
      <div className="flex items-center gap-2">
        {action}
        <ThemeSwitch />
      </div>
    </header>
  );
}
