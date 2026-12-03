"use client";

import { useEffect } from "react";

import { ErrorRetryButton } from "@/components/app-shell/ErrorRetryButton";
import { ErrorState } from "@/components/app-shell/ErrorState";
import { logServerError } from "@/lib/logServerError";

type AppErrorProps = {
  error: unknown;
  retry: () => void;
};

// Erro de uma página de (app): aparece dentro do shell (a barra lateral
// continua ali). Sem <main>: o SidebarInset já é o <main> (o `ErrorState` de
// `placement="app"` é um <div>). O erro da raiz (src/app/error.tsx) fica para
// quem está fora do shell.
export default function AppError({ error, retry }: AppErrorProps) {
  useEffect(() => {
    logServerError(error, "error-boundary");
  }, [error]);

  return (
    <ErrorState
      code="Ops"
      title="Algo deu errado"
      action={<ErrorRetryButton retry={retry} />}
    />
  );
}
