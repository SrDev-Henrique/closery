import {
  DEMO_ENV_FLAG,
  DEMO_VISITOR_EMAIL,
  DEMO_VISITOR_PASSWORD_ENV,
} from "@/features/demo/constants";
import { isDemoMode } from "@/features/demo/demoMode";

import type { DemoWorldSummary } from "./seed";

// A lógica de decisão do script `demo:seed` (scripts/demoSeed.ts): argumentos e recusas, em funções puras, sem banco
// nem rede. Sem `server-only`: o script roda fora do Next.

export const DEMO_SEED_MIN_PASSWORD_LENGTH = 8;

// O host do Neon de desenvolvimento (a branch com as contas de teste da equipe): o seed apaga e recria a operação
// inteira, então nunca pode rodar nele. Só o prefixo do host, sem a região nem o domínio.
export const DEV_DATABASE_HOST_PREFIXES: readonly string[] = ["ep-long-math"];

const CONFIRM_FLAG = "--confirmar-host";
const USAGE = "Uso: bun run demo:seed --confirmar-host=<host do banco>";

export type DemoSeedArgs = { confirmHost: string | null };

/** Lê `--confirmar-host=<host>` ou `--confirmar-host <host>`; qualquer outro argumento é erro. */
export function parseDemoSeedArgs(argv: readonly string[]): DemoSeedArgs {
  let confirmHost: string | null = null;
  let seen = false;
  for (let index = 0; index < argv.length; ) {
    const arg = argv[index] ?? "";
    let value: string | null = null;
    let consumed = 1;
    if (arg === CONFIRM_FLAG) {
      const next = argv[index + 1];
      if (next === undefined) {
        throw new Error(`Falta o valor de ${CONFIRM_FLAG}. ${USAGE}`);
      }
      value = next;
      consumed = 2;
    } else if (arg.startsWith(`${CONFIRM_FLAG}=`)) {
      value = arg.slice(CONFIRM_FLAG.length + 1);
    }
    if (value === null) {
      throw new Error(`Argumento desconhecido: ${arg}. ${USAGE}`);
    }
    if (seen) {
      throw new Error(
        `${CONFIRM_FLAG} foi informado mais de uma vez. ${USAGE}`,
      );
    }
    seen = true;
    const trimmed = value.trim();
    confirmHost = trimmed === "" ? null : trimmed;
    index += consumed;
  }
  return { confirmHost };
}

export type DemoSeedDecision =
  | { ok: true; password: string }
  | { ok: false; message: string };

/** O host é o de desenvolvimento? (sem diferença de caixa) */
export function isDevDatabaseHost(databaseHost: string): boolean {
  const host = databaseHost.toLowerCase();
  return DEV_DATABASE_HOST_PREFIXES.some((prefix) => host.startsWith(prefix));
}

/**
 * Decide se o seed pode rodar. As recusas, nesta ordem: o ambiente não é o da demo (`CLOSERY_DEMO` diferente de `1`);
 * a senha do visitante ausente ou curta; o banco de destino é o de desenvolvimento; o host não foi confirmado ou
 * não confere com o banco. A mensagem nunca leva a senha, só o nome da variável.
 */
export function decideDemoSeed(input: {
  confirmHost: string | null;
  databaseHost: string;
  env: Record<string, string | undefined>;
}): DemoSeedDecision {
  const { confirmHost, databaseHost, env } = input;

  if (!isDemoMode(env)) {
    return {
      ok: false,
      message: `Recusado: ${DEMO_ENV_FLAG}=1 não está definido. O seed da demo só roda com o ambiente da demo; ele apaga e recria a operação inteira do banco.`,
    };
  }

  const password = env[DEMO_VISITOR_PASSWORD_ENV];
  if (password === undefined || password === "") {
    return {
      ok: false,
      message: `Recusado: defina ${DEMO_VISITOR_PASSWORD_ENV} (a senha da conta do visitante, com ao menos ${DEMO_SEED_MIN_PASSWORD_LENGTH} caracteres).`,
    };
  }
  if (password.length < DEMO_SEED_MIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      message: `Recusado: ${DEMO_VISITOR_PASSWORD_ENV} precisa ter ao menos ${DEMO_SEED_MIN_PASSWORD_LENGTH} caracteres.`,
    };
  }

  if (isDevDatabaseHost(databaseHost)) {
    return {
      ok: false,
      message: `Recusado: o banco de destino (${databaseHost}) é o de desenvolvimento. O seed da demo apaga a operação inteira e nunca roda nele.`,
    };
  }

  if (confirmHost === null) {
    return {
      ok: false,
      message: `Confirme o banco de destino: rode de novo com ${CONFIRM_FLAG}=${databaseHost}`,
    };
  }
  if (confirmHost.toLowerCase() !== databaseHost.toLowerCase()) {
    return {
      ok: false,
      message: `${CONFIRM_FLAG} não confere com o banco de destino (${databaseHost}). Nada foi alterado.`,
    };
  }

  return { ok: true, password };
}

// Só o host: a connection string tem usuário e senha e nunca é impressa.
export function formatDemoSeedTarget(databaseHost: string): string {
  return `Banco de destino: ${databaseHost}`;
}

export function formatDemoSeedOutput(summary: DemoWorldSummary): string {
  return [
    "Mundo da demo restaurado.",
    "",
    `Setores: ${summary.sectors}`,
    `Pessoas: ${summary.users} (${summary.users - 1} funcionários e o visitante)`,
    `Passagens: ${summary.handovers} (${summary.corrections} correções do administrador)`,
    `Solicitações: ${summary.requests} (${summary.comments} comentários)`,
    "",
    `O visitante (${DEMO_VISITOR_EMAIL}) entra com a senha de ${DEMO_VISITOR_PASSWORD_ENV}.`,
  ].join("\n");
}

const SAFE_ERROR_CODE = /^[A-Za-z0-9_]{1,32}$/;

function safeCodeOf(value: unknown): string | null {
  if (typeof value !== "object" || value === null) return null;
  const code: unknown = Reflect.get(value, "code");
  return typeof code === "string" && SAFE_ERROR_CODE.test(code) ? code : null;
}

// Só os erros do próprio script (Error puro: argumento, recusa) mostram a mensagem. Qualquer outro (o erro do Drizzle
// traz o SQL e os parâmetros, com o hash da senha) vira uma linha sem conteúdo.
export function formatDemoSeedError(error: unknown): string {
  if (
    error instanceof Error &&
    Object.getPrototypeOf(error) === Error.prototype
  ) {
    return `Erro: ${error.message}`;
  }
  const name = error instanceof Error ? error.constructor.name : "NonError";
  const code =
    safeCodeOf(error) ??
    safeCodeOf(error instanceof Error ? error.cause : null);
  const detail = code === null ? name : `${name}, código ${code}`;
  return `Erro: falha inesperada ao restaurar o mundo da demo (${detail}). A restauração roda numa transação: o banco ficou como estava.`;
}
