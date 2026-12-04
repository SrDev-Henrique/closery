import { test as setup } from "@playwright/test";
import { hashPassword } from "better-auth/crypto";
import { not, sql } from "drizzle-orm";

import { user } from "@/db/schema/auth";
import { DEMO_EMAIL_DOMAIN } from "@/features/demo/constants";
import { restoreDemoWorld } from "@/features/demo/world/restore";

import { E2E_DEMO_VISITOR_PASSWORD, openE2eDb } from "../db";

// Roda depois de TODOS os specs normais (o projeto `demo-restore` depende do `chromium`): apaga a operação do banco
// do E2E e recria o mundo inventado da demonstração, com a senha do visitante gravada como o `demo:seed` faz (o hash
// do Better Auth em `account.password`; a senha em si nunca é impressa). As contas que os specs de antes criaram saem
// em seguida (sessões, contas de login e passkeys vão junto, em cascata): o cadastro aberto da demonstração tem teto
// de contas, e os specs normais já criam quase todas as vagas, então sem isto o "Criar conta" bateria no teto.
setup("restaura o mundo inventado da demonstração", async () => {
  // O mundo é grande (setores, meses de passagens e solicitações) e o banco é um PGlite em memória.
  setup.setTimeout(120_000);

  const visitorPasswordHash = await hashPassword(E2E_DEMO_VISITOR_PASSWORD);
  const { pool, db } = openE2eDb();
  try {
    await restoreDemoWorld(db, new Date(), { visitorPasswordHash });
    await db
      .delete(user)
      .where(not(sql`lower(${user.email}) like ${`%@${DEMO_EMAIL_DOMAIN}`}`));
  } finally {
    await pool.end();
  }
});
