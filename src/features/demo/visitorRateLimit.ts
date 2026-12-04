import "server-only";

import { randomUUID } from "node:crypto";

import { sql } from "drizzle-orm";

import { rateLimit } from "@/db/schema/auth";
import type { Db } from "@/db/types";

// O limite do acesso de visitante. O limiter do Better Auth só atua no roteador HTTP (`/api/auth/*`), e o
// `signInAsVisitorAction` chama `auth.api.signInEmail` direto (Server Action): então o contador é nosso, na
// mesma tabela `rate_limit` (a chave não colide com a do Better Auth, que é `<ip>|<caminho>`).
export const VISITOR_LOGIN_MAX_ATTEMPTS = 10;
export const VISITOR_LOGIN_WINDOW_MS = 60_000;

// Quem não tem IP confiável (sem o cabeçalho, ou com vários valores, que só aparecem fora da Vercel) divide um
// balde só: o mesmo que o Better Auth faz com `no-trusted-ip`.
const SHARED_BUCKET = "sem-ip";
const IP_SHAPE = /^[0-9a-fA-F:.]{2,45}$/;

// O IP do cliente. Por trás da Vercel o `x-forwarded-for` chega sobrescrito com um valor só (o Better Auth
// confia nele pelo mesmo motivo, `createAuth.ts`). Valor com cara de lixo ou com vários IPs vira o balde
// compartilhado: nenhuma chave inventada pelo cliente entra na tabela.
export function clientBucketOf(forwardedFor: string | null): string {
  const value = forwardedFor?.trim() ?? "";
  return IP_SHAPE.test(value) ? value.toLowerCase() : SHARED_BUCKET;
}

export function visitorRateLimitKey(bucket: string): string {
  return `demo-visitor|${bucket}`;
}

// Conta UMA tentativa e diz se ela cabe na janela. Um único `INSERT … ON CONFLICT DO UPDATE … RETURNING`:
// nunca ler e depois gravar (duas tentativas ao mesmo tempo contariam como uma). A janela é fixa e começa na
// primeira tentativa dela (`last_request` guarda o início); passada a janela, o contador volta a 1. Tentativa
// recusada também conta, mas não estende a janela.
export async function takeVisitorLoginSlot(
  db: Db,
  bucket: string,
  nowMs: number,
): Promise<boolean> {
  const windowOver = sql`${rateLimit.lastRequest} <= ${nowMs - VISITOR_LOGIN_WINDOW_MS}`;
  const [row] = await db
    .insert(rateLimit)
    .values({
      id: randomUUID(),
      key: visitorRateLimitKey(bucket),
      count: 1,
      lastRequest: nowMs,
    })
    .onConflictDoUpdate({
      target: rateLimit.key,
      set: {
        count: sql`case when ${windowOver} then 1 else ${rateLimit.count} + 1 end`,
        lastRequest: sql`case when ${windowOver} then ${nowMs} else ${rateLimit.lastRequest} end`,
      },
    })
    .returning({ count: rateLimit.count });
  // Fail-closed: sem a linha de volta não há como contar, então não passa.
  return row !== undefined && row.count <= VISITOR_LOGIN_MAX_ATTEMPTS;
}
