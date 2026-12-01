"use client";

import {
  createContext,
  type ReactNode,
  type TransitionStartFunction,
  useContext,
  useMemo,
  useTransition,
} from "react";

type ScopedTransition = [
  isPending: boolean,
  startTransition: TransitionStartFunction,
];

const TransitionScopeContext = createContext<ScopedTransition | null>(null);

/**
 * Uma transição compartilhada: quem está dentro do escopo (`useScopedTransition`) começa a sua
 * transição nela, e todos veem o mesmo `isPending`. Serve para o filtro, a troca de setor e a troca de
 * página de uma tela escurecerem a mesma lista (Passagens). Só contexto: nenhum elemento e nenhum script,
 * então pode ficar acima de um `Suspense` sem quebrar a hidratação.
 */
export function TransitionScope({ children }: { children: ReactNode }) {
  const [isPending, startTransition] = useTransition();
  const value = useMemo<ScopedTransition>(
    () => [isPending, startTransition],
    [isPending],
  );
  return (
    <TransitionScopeContext value={value}>{children}</TransitionScopeContext>
  );
}

/**
 * A transição do escopo mais próximo; fora de um escopo, uma transição local (o hook sempre chama
 * `useTransition`, então as regras dos hooks valem nos dois casos).
 */
export function useScopedTransition(): ScopedTransition {
  const local = useTransition();
  return useContext(TransitionScopeContext) ?? local;
}
