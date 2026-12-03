import "server-only";

import { resolveDatabaseUrls } from "@/db/databaseUrl";

// A decisão de o painel de Tweaks existir (só no app visual; scripts/visual/env.sh liga as variáveis).
// Pura: recebe o ambiente e o e-mail da sessão, sem ler nada por conta própria, para o teste cobrir cada
// combinação. O painel é um cliente fino do processo local `bun run visual:tweaks` (porta 3203): aqui
// nunca entra código de seed. Qualquer dúvida devolve `null` e nada vai para o HTML (fail-closed).

/** Onde o processo local escuta. A variável do app tem de ser exatamente esta. */
export const VISUAL_TWEAKS_URL = "http://127.0.0.1:3203";

/** A única conta que vê o painel (a administradora do mundo visual). */
export const VISUAL_TWEAKS_EMAIL = "ana.teste@example.com";

const VISUAL_DB_HOST = "127.0.0.1";
const VISUAL_DB_PORT = "54332";
// O token é o início (32 caracteres) de um sha256 em hexadecimal minúsculo.
const TOKEN_PATTERN = /^[0-9a-f]{32}$/;

type Env = Readonly<Record<string, string | undefined>>;

export type VisualTweaksConfig = { url: string; token: string };

// Só `postgres://…@127.0.0.1:54332`, SEM query nem fragmento: o `pg-connection-string` deixa
// `?host=…&port=…` vencer a autoridade da URL, então `…@127.0.0.1:54332/x?host=db.exemplo.com` falaria com
// outro banco. Qualquer `?` ou `#` recusa (até o vazio). A URL tem a senha: nada daqui a devolve nem a imprime.
function isVisualDatabaseUrl(connectionString: string | undefined): boolean {
  if (connectionString === undefined) return false;
  if (/[?#]/.test(connectionString)) return false;
  try {
    const parsed = new URL(connectionString);
    return (
      parsed.search === "" &&
      parsed.hash === "" &&
      (parsed.protocol === "postgres:" || parsed.protocol === "postgresql:") &&
      parsed.hostname === VISUAL_DB_HOST &&
      parsed.port === VISUAL_DB_PORT
    );
  } catch {
    return false;
  }
}

/**
 * O que o AMBIENTE decide, antes de ler a sessão: `VISUAL_TWEAKS=1`, a URL do processo local, o token, o
 * banco visual (a `DATABASE_URL` e a que o app de fato usa, que pode ser a `_POOLED`) e nenhum `VERCEL`.
 * O `Gate` chama isto primeiro: com o ambiente desligado, a página nem chega a ler a sessão.
 */
export function visualTweaksEnvConfig(env: Env): VisualTweaksConfig | null {
  if (env.VISUAL_TWEAKS !== "1") return null;
  if (env.VERCEL !== undefined) return null;
  if (env.VISUAL_TWEAKS_URL !== VISUAL_TWEAKS_URL) return null;
  const token = env.VISUAL_TWEAKS_TOKEN;
  if (token === undefined || !TOKEN_PATTERN.test(token)) return null;
  if (!isVisualDatabaseUrl(env.DATABASE_URL)) return null;
  if (!isVisualDatabaseUrl(resolveDatabaseUrls(env).runtime)) return null;
  return { url: VISUAL_TWEAKS_URL, token };
}

/** O ambiente certo E a sessão da Ana: só então o painel existe. Qualquer outra pessoa recebe `null`. */
export function visualTweaksConfig(
  env: Env,
  email: string | null | undefined,
): VisualTweaksConfig | null {
  const config = visualTweaksEnvConfig(env);
  if (config === null) return null;
  if (typeof email !== "string") return null;
  if (email.trim().toLowerCase() !== VISUAL_TWEAKS_EMAIL) return null;
  return config;
}
