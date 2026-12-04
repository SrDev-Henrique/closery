import { loadEnvConfig } from "@next/env";
import { hashPassword } from "better-auth/crypto";

import { createDb, createPool } from "@/db/client";
import { databaseHostOf } from "@/db/databaseHost";
import { resolveDatabaseUrls } from "@/db/databaseUrl";
import { restoreDemoWorld } from "@/features/demo/world/restore";
import {
  decideDemoSeed,
  formatDemoSeedError,
  formatDemoSeedOutput,
  formatDemoSeedTarget,
  parseDemoSeedArgs,
} from "@/features/demo/world/seedCli";

// Restaura o mundo inventado da demo no banco apontado por DATABASE_URL: apaga a operação (passagens, solicitações,
// cadastros, convites), recria o mundo e grava a conta de login do visitante. Mantém usuários, sessões e passkeys.
// Roda fora do Next, como `admin:invite`: carrega .env/.env.local com as mesmas regras e importa só módulos sem
// `server-only`. Todas as recusas moram em `decideDemoSeed` (puro, testado).
async function main(): Promise<void> {
  loadEnvConfig(process.cwd());

  const { confirmHost } = parseDemoSeedArgs(process.argv.slice(2));

  const connectionString = resolveDatabaseUrls(process.env).runtime;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL ausente: aponte para o banco da demo (variável de ambiente ou .env.local).",
    );
  }

  // Antes de qualquer escrita: mostra o alvo (só o host) e decide.
  const databaseHost = databaseHostOf(connectionString);
  console.log(formatDemoSeedTarget(databaseHost));
  const decision = decideDemoSeed({
    confirmHost,
    databaseHost,
    env: process.env,
  });
  if (!decision.ok) {
    throw new Error(decision.message);
  }

  // A senha vira o hash que o Better Auth grava em `account.password`; ela mesma nunca é impressa.
  const visitorPasswordHash = await hashPassword(decision.password);

  const pool = createPool(connectionString);
  try {
    const summary = await restoreDemoWorld(createDb(pool), new Date(), {
      visitorPasswordHash,
    });
    console.log(formatDemoSeedOutput(summary));
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(formatDemoSeedError(error));
  process.exitCode = 1;
});
