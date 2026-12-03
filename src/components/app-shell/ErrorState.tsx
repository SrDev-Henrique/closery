import { cn } from "cn";
import { House } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { authButtonClass } from "@/components/auth/authButton";

// A tela dos cinco arquivos de erro do Next (`error.tsx`, `global-error.tsx` e `not-found.tsx` da raiz;
// `error.tsx` e `not-found.tsx` de `(app)`): uma coluna centralizada de no máximo 560px com o código
// decorativo ("Ops" ou "404", só desenho: `aria-hidden`, na cor `accent`, um tom acima do fundo), o `h1` e
// a ação. A mensagem do erro NUNCA entra aqui: quem chama passa só o título e o botão. Servidor: sem
// "use client" (o botão de tentar de novo é o `ErrorRetryButton`, que é client).
//
// `placement` diz onde a tela mora, e muda o casco:
// - "app": dentro do shell. É um `<div>` (o `SidebarInset` já é o `<main>`) com `flex-1`; o container de
//   `(app)/layout.tsx` já dá o padding lateral e 48px embaixo, então aqui entra só a folga de cima e o que
//   falta embaixo para o bloco ficar acima do centro (24px em cima e 120px embaixo, 16 e 96 no celular).
//   Celular = o corte do shell, `max-md` (860).
// - "public": fora do app (sem sidebar). É o `<main>` da página, com o padding lateral próprio (40px, 16px
//   no celular) e o `PublicHeader` (ou a marca, no `global-error`) por quem chama, antes dele. Celular =
//   o VIEWPORT abaixo de 760px, o mesmo corte do `PublicHeader`.
// No celular a ação ocupa a largura toda (`*:w-full` no invólucro dela).
type Placement = "app" | "public";

const STYLES: Record<
  Placement,
  { root: string; code: string; title: string; action: string }
> = {
  app: {
    root: "flex flex-1 items-center justify-center pt-6 pb-18 max-md:pt-4 max-md:pb-12",
    code: "text-[200px] leading-none max-md:text-[120px]",
    title: "text-[64px] leading-[0.95] max-md:text-[40px]",
    action: "max-md:*:w-full",
  },
  public: {
    root: "flex flex-1 items-center justify-center px-10 pt-6 pb-30 max-[760px]:px-4 max-[760px]:pt-4 max-[760px]:pb-24",
    code: "text-[200px] leading-none max-[760px]:text-[120px]",
    title: "text-[64px] leading-[0.95] max-[760px]:text-[40px]",
    action: "max-[760px]:*:w-full",
  },
};

type ErrorStateProps = {
  /** O código decorativo: "404" ou "Ops". */
  code: string;
  /** O `h1`: "Algo deu errado" ou "Página não encontrada". */
  title: string;
  /** O botão ou o link de saída (54px, primário). */
  action: ReactNode;
  placement?: Placement;
};

export function ErrorState({
  code,
  title,
  action,
  placement = "app",
}: ErrorStateProps) {
  const styles = STYLES[placement];
  const Root = placement === "public" ? "main" : "div";
  return (
    <Root className={styles.root}>
      <div className="flex w-full max-w-[560px] flex-col items-center gap-[26px] text-center">
        <span
          aria-hidden="true"
          className={cn(
            "-mb-2 font-heading font-black tracking-[-0.06em] text-accent select-none",
            styles.code,
          )}
        >
          {code}
        </span>
        <h1
          className={cn(
            "font-heading font-black tracking-[-0.04em] text-balance",
            styles.title,
          )}
        >
          {title}
        </h1>
        <div className={cn("flex w-full justify-center", styles.action)}>
          {action}
        </div>
      </div>
    </Root>
  );
}

// O "Voltar ao início" do 404. `authButtonClass` é o `buttonVariants` em 54px, num <Link> cru, e não um
// `Button render={<Link />}`: o Button do Base UI põe role="button" no <a>, e navegação tem que continuar
// sendo link.
export function ErrorHomeLink() {
  return (
    <Link href="/" className={authButtonClass("primary")}>
      <House aria-hidden="true" />
      Voltar ao início
    </Link>
  );
}
