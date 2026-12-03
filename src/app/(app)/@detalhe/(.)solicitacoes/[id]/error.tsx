"use client";

import { useEffect } from "react";

import { RequestSheet } from "@/components/solicitacoes/RequestSheet";
import { Button } from "@/components/ui/button";
import { SheetTitle } from "@/components/ui/sheet";
import { logServerError } from "@/lib/logServerError";

type InterceptedRequestErrorProps = {
  error: unknown;
  retry: () => void;
};

// Erro do preview da solicitação (P54, SF-E20): fica DENTRO do painel. Este boundary mora acima da
// `page` do slot, e o `RequestSheet` que ela renderizava sai da árvore junto com o erro; por isso o
// erro monta o próprio painel (a barra, o "Fechar" e a trava de um `router.back()` só). O
// `retry()` refaz a busca no servidor, como o `(app)/error.tsx`. O resto do app continua no
// `(app)/error.tsx` e na raiz. Sem `<main>` e sem a mensagem do erro na tela: o log leva só o
// resumo (`logServerError`).
export default function InterceptedRequestError({
  error,
  retry,
}: InterceptedRequestErrorProps) {
  useEffect(() => {
    logServerError(error, "error-boundary");
  }, [error]);

  return (
    <RequestSheet>
      <div className="flex flex-col items-start gap-5 pt-2">
        <SheetTitle className="text-[26px] leading-[1.1] font-black tracking-[-0.02em] text-pretty break-words">
          Não foi possível abrir a solicitação.
        </SheetTitle>
        <Button type="button" size="pill-sm" onClick={() => retry()}>
          Tentar de novo
        </Button>
      </div>
    </RequestSheet>
  );
}
