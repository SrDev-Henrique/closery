import { createHash, timingSafeEqual } from "node:crypto";

// A autenticação do cron da Vercel: `Authorization: Bearer <CRON_SECRET>`. Comparação em tempo constante (os dois
// lados passam por SHA-256 antes, então o tamanho do segredo também não vaza pelo tempo). Esquema errado
// (`Basic …`), o segredo sem `Bearer` ou cabeçalho ausente não passam.
export function bearerMatches(
  authorization: string | null,
  secret: string,
): boolean {
  if (authorization === null) return false;
  const expected = createHash("sha256").update(`Bearer ${secret}`).digest();
  const given = createHash("sha256").update(authorization).digest();
  return timingSafeEqual(expected, given);
}

// Segredo ausente, vazio ou só espaços não autentica ninguém: a rota recusa (503) em vez de aceitar `Bearer `.
export function hasUsableSecret(secret: string | undefined): secret is string {
  return secret !== undefined && secret.trim() !== "";
}
