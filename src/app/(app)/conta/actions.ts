"use server";

import { headers } from "next/headers";

import type { AdminResult } from "@/features/admin/result";
import { runAction } from "@/features/admin/runAction";
import {
  revokeOtherSessions,
  revokeOwnSession,
} from "@/features/sessions/revokeSessions";
import {
  revokeOtherSessionsSchema,
  revokeSessionSchema,
} from "@/features/sessions/schemas";
import { auth } from "@/lib/auth";
import { getSessionId, requireUser } from "@/lib/auth/session";

// "Sessões ativas" da Conta. As duas actions são de quem está logado (o portão completo) e só mexem nas
// sessões DA PRÓPRIA pessoa: quem é vem da sessão, a entrada nunca leva o id da pessoa nem o token (só o id
// da linha). Revalidam o grupo (app) em `ok`, e é isso que atualiza a lista sem recarregar.

// Encerra uma sessão da própria pessoa (a do aparelho em uso não: para ela existe o "Sair").
export async function revokeSessionAction(
  input: unknown,
): Promise<AdminResult> {
  const actor = await requireUser();
  const currentSessionId = await getSessionId();
  const requestHeaders = await headers();
  return runAction({
    actor,
    schema: revokeSessionSchema,
    input,
    revalidate: "/(app)",
    run: ({ db, now, actor: person, input: target }) =>
      revokeOwnSession(
        {
          db,
          auth,
          headers: requestHeaders,
          actor: person,
          currentSessionId,
          now,
        },
        target,
      ),
  });
}

// Encerra todas as outras sessões da própria pessoa; devolve quantas eram.
export async function revokeOtherSessionsAction(): Promise<
  AdminResult<{ count: number }>
> {
  const actor = await requireUser();
  const currentSessionId = await getSessionId();
  const requestHeaders = await headers();
  return runAction({
    actor,
    schema: revokeOtherSessionsSchema,
    input: {},
    revalidate: "/(app)",
    run: ({ db, now, actor: person }) =>
      revokeOtherSessions({
        db,
        auth,
        headers: requestHeaders,
        actor: person,
        currentSessionId,
        now,
      }),
  });
}
