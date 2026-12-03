"use client";

import { RefreshCw } from "lucide-react";
import { useTransition } from "react";

import { AuthButton } from "@/components/auth/AuthFields";

// O "Tentar de novo" das telas de erro. `retry()` do Next (`error.tsx` e `global-error.tsx`) busca a tela
// de novo e a monta no lugar do erro; ele roda dentro de uma transição própria, e o `useTransition` daqui
// fica pendente até essa nova montagem acabar (ou falhar de novo: o erro volta e a tela continua a mesma).
// Pendente: o ícone vira o spinner (parado com movimento reduzido), `aria-disabled` e cursor `progress`, e
// o `AuthButton` ignora o clique (não chama `retry()` duas vezes) sem tirar o foco do botão. O texto não
// muda. A mensagem do erro não passa por aqui.
export function ErrorRetryButton({ retry }: { retry: () => void }) {
  const [pending, startTransition] = useTransition();
  return (
    <AuthButton
      icon={<RefreshCw aria-hidden="true" />}
      pending={pending}
      className="mt-0"
      onClick={() => startTransition(() => retry())}
    >
      Tentar de novo
    </AuthButton>
  );
}
