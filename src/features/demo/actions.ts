"use server";

import { z } from "zod";

import { type AdminResult, fail, ok } from "@/features/admin/result";
import { runAction } from "@/features/admin/runAction";
import type { Authz } from "@/features/authz/authz";
import { getSessionId, requireAdmin } from "@/lib/auth/session";

import { DEMO_HOME_PATH } from "./constants";
import { isDemoMode } from "./demoMode";
import { TOUR_UNAVAILABLE_MESSAGE } from "./messages";
import { writeTourCookie } from "./tour";

// As Server Actions do tour da demonstração (o Onboarding que roda a cada login de administrador). Concluir e
// pular fazem a mesma coisa (gravam o cookie com o id da sessão atual, e o tour não volta nesta sessão) e ficam
// separadas para a tela dizer cada uma pelo nome. Devolvem o destino e o cliente navega, como o resto do projeto.
// Só o administrador tem tour: `requireAdmin` dá 404 ao operador. Server Action nunca é redirecionada pelo
// tour pendente (`requireUser`, em `lib/auth/session.ts`), então o portão padrão basta aqui. Sem a variável da
// demo a action recusa e não grava nada.

async function markTourSeen(
  actor: Authz,
): Promise<AdminResult<{ destination: string }>> {
  return runAction({
    actor,
    schema: z.object({}).strict(),
    input: {},
    revalidate: null,
    run: async () => {
      if (!isDemoMode()) return fail("FORBIDDEN", TOUR_UNAVAILABLE_MESSAGE);
      const sessionId = await getSessionId();
      if (sessionId === null)
        return fail("FORBIDDEN", TOUR_UNAVAILABLE_MESSAGE);
      await writeTourCookie(sessionId);
      return ok({ destination: DEMO_HOME_PATH });
    },
  });
}

export async function completeTourAction(): Promise<
  AdminResult<{ destination: string }>
> {
  const actor = await requireAdmin();
  return markTourSeen(actor);
}

export async function skipTourAction(): Promise<
  AdminResult<{ destination: string }>
> {
  const actor = await requireAdmin();
  return markTourSeen(actor);
}
