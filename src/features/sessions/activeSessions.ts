import "server-only";

import { and, asc, desc, eq, gt, sql } from "drizzle-orm";

import { session } from "@/db/schema/auth";
import type { Db } from "@/db/types";
import type { Authz } from "@/features/authz/authz";
import { isProtectedAccount } from "@/features/demo/protectedAccounts";

import { formatLastAccess } from "./lastAccess";
import type { ActiveSessionRow, ActiveSessions } from "./types";
import { describeUserAgent } from "./userAgent";

// Teto da lista (toda lista tem limite no servidor). Uma pessoa tem poucas sessões abertas; quem passa
// disso é a conta compartilhada do visitante da demonstração, em que cada visita abre uma sessão.
export const MAX_LISTED_SESSIONS = 50;

// As sessões abertas da PRÓPRIA pessoa, prontas para a tela. Lê a tabela `session` direto, e não
// `auth.api.listSessions`: aquele endpoint exige sessão "fresca" (a de mais de 1 dia responde 403
// SESSION_NOT_FRESH) e a lista sumiria para quem entrou ontem; afrouxar o `freshAge` enfraqueceria o
// `addPasskey`. O TOKEN nunca sai daqui (nem é selecionado): a tela só recebe o `id` da linha.
//
// A atual vem primeiro (e entra mesmo se estiver além do teto), depois a de acesso mais recente; o `id`
// desempata. "Último acesso" é `updatedAt`, que o Better Auth só move quando renova a sessão (uma vez por
// dia de uso): a granularidade é de dia, e é isso que a tela promete.
export async function loadActiveSessions(
  db: Db,
  authz: Authz,
  currentSessionId: string | null,
  now: Date,
): Promise<ActiveSessions> {
  const currentFirst =
    currentSessionId === null
      ? []
      : [desc(sql`(${session.id} = ${currentSessionId})`)];

  const rows = await db
    .select({
      id: session.id,
      userAgent: session.userAgent,
      ipAddress: session.ipAddress,
      updatedAt: session.updatedAt,
    })
    .from(session)
    .where(and(eq(session.userId, authz.userId), gt(session.expiresAt, now)))
    .orderBy(...currentFirst, desc(session.updatedAt), asc(session.id))
    .limit(MAX_LISTED_SESSIONS);

  const sessions = rows.map((row): ActiveSessionRow => {
    const current = row.id === currentSessionId;
    const device = describeUserAgent(row.userAgent);
    const ip = row.ipAddress?.trim();
    return {
      id: row.id,
      label: device.label,
      kind: device.kind,
      ip: ip ? ip : null,
      lastAccess: formatLastAccess({ updatedAt: row.updatedAt, now, current }),
      current,
    };
  });

  return { sessions, canRevoke: !isProtectedAccount(authz.email) };
}
