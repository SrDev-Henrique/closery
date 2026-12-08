import "server-only";

import { and, count, eq, gt, ne } from "drizzle-orm";

import { session } from "@/db/schema/auth";
import type { Db } from "@/db/types";
import {
  type AdminFailure,
  type AdminResult,
  fail,
  ok,
} from "@/features/admin/result";
import type { Authz } from "@/features/authz/authz";
import { isProtectedAccount } from "@/features/demo/protectedAccounts";
import type { Auth } from "@/lib/auth/createAuth";

import {
  CURRENT_SESSION_MESSAGE,
  PROTECTED_SESSIONS_MESSAGE,
  SESSION_NOT_FOUND_MESSAGE,
} from "./messages";

export type RevokeSessionsDeps = {
  db: Db;
  auth: Auth;
  // Os cabeçalhos da requisição (o cookie da sessão atual): é por eles que o Better Auth sabe quem pede.
  headers: Headers;
  actor: Authz;
  // O id da sessão em uso (`getSessionId()`); nulo = não deu para saber, e então nada se encerra (falha fechada).
  currentSessionId: string | null;
  now: Date;
};

// `disableRefresh`: o Better Auth, ao ler a sessão de quem pede, estenderia `expiresAt` no banco e jogaria o
// Set-Cookie fora (Server Action não devolve o cookie dessa chamada). É o mesmo cuidado do `getAuthz`.
const READ_ONLY_SESSION = { disableRefresh: true } as const;

// A demonstração tem uma conta compartilhada: quem entra por ela não derruba as sessões dos outros visitantes.
// A tela esconde os botões; aqui é a recusa de verdade. Vem antes de qualquer consulta.
function protectedRefusal(actor: Authz): AdminFailure | null {
  return isProtectedAccount(actor.email)
    ? fail("FORBIDDEN", PROTECTED_SESSIONS_MESSAGE)
    : null;
}

// Encerra UMA sessão da própria pessoa, a do `id` da linha. A sessão atual não se encerra por aqui (para ela
// existe o "Sair"). Quem revoga é o Better Auth (apaga a linha), mas ele devolve `status: true` MESMO quando
// o token é de outra pessoa (e então não apaga nada). Por isso o domínio acha a sessão pelo id ENTRE AS DA
// PRÓPRIA PESSOA, ainda não vencidas, e só então passa o token à biblioteca. Id de outra pessoa, inexistente
// ou vencido: a mesma resposta, para não dizer se um id existe.
export async function revokeOwnSession(
  deps: RevokeSessionsDeps,
  input: { sessionId: string },
): Promise<AdminResult> {
  const refused = protectedRefusal(deps.actor);
  if (refused) return refused;
  // Sem saber qual é a sessão atual não há como garantir que ela fica de pé: falha fechada.
  if (
    deps.currentSessionId === null ||
    input.sessionId === deps.currentSessionId
  ) {
    return fail("FORBIDDEN", CURRENT_SESSION_MESSAGE);
  }

  const { db, actor, now } = deps;
  const [target] = await db
    .select({ token: session.token })
    .from(session)
    .where(
      and(
        eq(session.id, input.sessionId),
        eq(session.userId, actor.userId),
        gt(session.expiresAt, now),
      ),
    )
    .limit(1);
  if (!target) return fail("NOT_FOUND", SESSION_NOT_FOUND_MESSAGE);

  await deps.auth.api.revokeSession({
    headers: deps.headers,
    body: { token: target.token },
    query: READ_ONLY_SESSION,
  });
  return ok();
}

// Encerra todas as outras sessões da própria pessoa, menos a atual. `count` é quantas ainda valiam (não
// vencidas) na hora; com nenhuma, nem chama a biblioteca.
export async function revokeOtherSessions(
  deps: RevokeSessionsDeps,
): Promise<AdminResult<{ count: number }>> {
  const refused = protectedRefusal(deps.actor);
  if (refused) return refused;
  const { currentSessionId } = deps;
  if (currentSessionId === null) {
    return fail("FORBIDDEN", CURRENT_SESSION_MESSAGE);
  }

  const [others] = await deps.db
    .select({ value: count() })
    .from(session)
    .where(
      and(
        eq(session.userId, deps.actor.userId),
        ne(session.id, currentSessionId),
        gt(session.expiresAt, deps.now),
      ),
    );
  const total = others?.value ?? 0;
  if (total === 0) return ok({ count: 0 });

  await deps.auth.api.revokeOtherSessions({
    headers: deps.headers,
    query: READ_ONLY_SESSION,
  });
  return ok({ count: total });
}
