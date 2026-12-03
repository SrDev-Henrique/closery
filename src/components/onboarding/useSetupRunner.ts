"use client";

import { unstable_rethrow, useRouter } from "next/navigation";
import { useCallback, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import {
  type AdminResult,
  fail,
  INTERNAL_ERROR_MESSAGE,
} from "@/features/admin/result";

export type SetupRunOptions<T extends object> = {
  /** Toast de sucesso (ou uma função do resultado); sem texto, o sucesso é silencioso (a lista já mostra). */
  success?: string | ((result: { ok: true } & T) => string);
  /** Padrão true: o erro vira toast. Formulário e modal passam false e mostram o erro no campo. */
  showError?: boolean;
};

export type SetupRun = <T extends object>(
  action: () => Promise<AdminResult<T>>,
  options?: SetupRunOptions<T>,
) => Promise<AdminResult<T>>;

/**
 * Roda uma Server Action da Configuração: converte exceção (rede, servidor) em falha INTERNAL, cuida dos
 * toasts e, no sucesso, pede os dados de novo ao servidor (`router.refresh()` numa transição: a tela atual
 * fica no lugar até chegarem). A tela não guarda cópia dos dados: o que ela mostra é o que veio do servidor.
 *
 * `busy` vale desde o início da chamada até os dados novos chegarem; quem valida o "Continuar" espera por
 * ele, para nunca validar o que já mudou. `failures` é quantas ações já falharam (um contador que só
 * cresce, lido na hora): quem esperou por `busy` compara antes e depois para saber se a ação que esperou
 * deu certo. Nunca lança por falha da action (um redirect do Next sobe de novo, mas só a
 * `completeSetupAction` redireciona e ela roda fora daqui).
 */
export function useSetupRunner(): {
  run: SetupRun;
  busy: boolean;
  failures: { readonly current: number };
} {
  const router = useRouter();
  const [inFlight, setInFlight] = useState(0);
  const [refreshing, startRefresh] = useTransition();
  const failures = useRef(0);

  const run: SetupRun = useCallback(
    async function runAction<T extends object>(
      action: () => Promise<AdminResult<T>>,
      options: SetupRunOptions<T> = {},
    ): Promise<AdminResult<T>> {
      setInFlight((count) => count + 1);
      let result: AdminResult<T> | null = null;
      try {
        result = await action();
      } catch (error) {
        unstable_rethrow(error);
        result = fail("INTERNAL", INTERNAL_ERROR_MESSAGE);
      } finally {
        // Antes de o `busy` baixar: quem espera por ele já encontra a falha contada.
        if (result && !result.ok) failures.current += 1;
        setInFlight((count) => count - 1);
      }

      if (result.ok) {
        const text =
          typeof options.success === "function"
            ? options.success(result)
            : options.success;
        if (text) toast.success(text);
        startRefresh(() => router.refresh());
      } else if (options.showError ?? true) {
        toast.error(result.message);
      }
      return result;
    },
    [router],
  );

  return { run, busy: inFlight > 0 || refreshing, failures };
}
