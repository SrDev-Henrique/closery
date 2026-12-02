"use client";

import { createContext, type ReactNode, useContext } from "react";
import { createPortal } from "react-dom";

import { Skeleton } from "@/components/ui/skeleton";

// O lugar dos selos na barra do painel. `undefined`: fora de um RequestSheet (o filho desenha no
// lugar, como na página e nos testes de peça). `null`: dentro, mas a barra ainda não montou (o filho
// não desenha: os selos nunca aparecem no corpo e depois saltam para a barra).
export const StatusSlotContext = createContext<HTMLElement | null | undefined>(
  undefined,
);

// Os selos do preview moram na barra fixa, ao lado do "Fechar" (SF-E17), e quem os conhece é o
// detalhe (o status vem do servidor e muda com `router.refresh()`): o filho do painel os manda para
// cá, por um portal no lugar que a barra guarda.
export function RequestSheetStatus({ children }: { children: ReactNode }) {
  const target = useContext(StatusSlotContext);
  if (target === undefined) return <>{children}</>;
  return target ? createPortal(children, target) : null;
}

// Os dois selos do esqueleto do preview (SF-E23): o mesmo lugar do selo de verdade.
export function RequestSheetStatusSkeleton() {
  return (
    <RequestSheetStatus>
      <Skeleton className="h-7 w-28 rounded-full" />
      <Skeleton className="h-7 w-24 rounded-full" />
    </RequestSheetStatus>
  );
}
