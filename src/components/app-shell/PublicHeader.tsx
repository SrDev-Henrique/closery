import { cn } from "cn";

import { ThemeSwitch } from "@/components/app-shell/ThemeSwitch";

// Cabeçalho das telas públicas, fora do shell (sem sidebar): Entrar, Redefinir senha, Convite e, no PR
// seguinte, a Privacidade e a página de erro. 76px, sem borda: a marca à esquerda (Satoshi 900, 26px) e o
// switch de tema do app à direita (o mesmo `ThemeSwitch` do `AppHeader`: não depende do `SidebarProvider`,
// só do `TooltipProvider` do RootLayout). O padding horizontal é 40px e 16px no celular; "celular" aqui é
// o VIEWPORT abaixo de 760px (corte do handoff do acesso, não o `md` de 860 do shell). Servidor: o
// `ThemeSwitch` é o único filho client.
export function PublicHeader({ className }: { className?: string }) {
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
      <ThemeSwitch />
    </header>
  );
}
