"use client";

import { useEffect } from "react";

import { ErrorRetryButton } from "@/components/app-shell/ErrorRetryButton";
import { ErrorState } from "@/components/app-shell/ErrorState";
import { PublicHeader } from "@/components/app-shell/PublicHeader";
import { logServerError } from "@/lib/logServerError";

type ErrorPageProps = {
  error: unknown;
  retry: () => void;
};

// Erro fora do shell (o layout de (app) também cai aqui): o cabeçalho público e o `<main>` da página.
// A mensagem do erro nunca aparece; o `logServerError` escreve só o resumo.
export default function ErrorPage({ error, retry }: ErrorPageProps) {
  useEffect(() => {
    logServerError(error, "error-boundary");
  }, [error]);

  return (
    <>
      <PublicHeader />
      <ErrorState
        placement="public"
        code="Ops"
        title="Algo deu errado"
        action={<ErrorRetryButton retry={retry} />}
      />
    </>
  );
}
