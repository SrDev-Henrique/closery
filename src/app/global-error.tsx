"use client";

import { useEffect } from "react";

import { ErrorRetryButton } from "@/components/app-shell/ErrorRetryButton";
import { ErrorState } from "@/components/app-shell/ErrorState";
import { logServerError } from "@/lib/logServerError";

import "./globals.css";

type GlobalErrorProps = {
  error: unknown;
  retry: () => void;
};

// Substitui o layout raiz quando ele mesmo quebra: precisa do próprio
// <html><body> e importa o CSS global (o layout não está ativo). Limite de erro
// não aceita `metadata`: o <title> é o do React 19 (vai para o <head>). O erro
// vai pelo logServerError (ponto único do log e do Sentry) e a mensagem dele
// nunca aparece na tela.
// O cabeçalho é só a marca (a mesma do `PublicHeader`, 76px): o `ThemeSwitch` não vive aqui. Sem o layout
// raiz não há o script do tema no <head> (o <html> abre sem a classe `dark`, então o switch começaria no
// claro mesmo para quem escolheu o escuro) nem o `TooltipProvider` e o `MotionProvider` (P95).
export default function GlobalError({ error, retry }: GlobalErrorProps) {
  useEffect(() => {
    logServerError(error, "global-error");
  }, [error]);

  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <title>Algo deu errado</title>
        <header className="flex h-[76px] shrink-0 items-center px-10 max-[760px]:px-4">
          <span className="font-heading text-[26px] leading-none font-black tracking-[-0.03em]">
            Closery
          </span>
        </header>
        <ErrorState
          placement="public"
          code="Ops"
          title="Algo deu errado"
          action={<ErrorRetryButton retry={retry} />}
        />
      </body>
    </html>
  );
}
