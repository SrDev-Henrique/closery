"use client";

import { createContext, useContext } from "react";

import type { InactiveCatalog } from "@/features/onboarding/tourInactive";

// O tour da demonstração (`/configuracao` com a configuração já concluída) reaproveita as etapas da Configuração
// inicial. O que muda nelas vem por este contexto, para as etapas não ganharem uma prop de modo cada uma: com
// `null` (a Configuração de verdade) tudo é como sempre foi; com um valor, "Excluir" vira "Desativar", "Copiar os
// turnos/itens de outro setor" some (copiar também só vale antes de concluir) e cada etapa lista os desativados com
// o "Reativar".

export type ReactivateTarget = {
  kind: "sector" | "shift" | "item" | "destination";
  id: string;
};

export type TourContextValue = {
  inactive: InactiveCatalog;
  /** Reativa o registro e pede os dados de novo. Devolve se deu certo (o erro já virou toast). */
  reactivate: (target: ReactivateTarget) => Promise<boolean>;
};

const TourContext = createContext<TourContextValue | null>(null);

export const TourProvider = TourContext.Provider;

/** O valor do tour, ou `null` na Configuração de verdade. */
export function useTour(): TourContextValue | null {
  return useContext(TourContext);
}
