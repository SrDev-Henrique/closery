import "server-only";

import { eq } from "drizzle-orm";

import {
  OPERATION_SETTINGS_ID,
  operationSettings,
} from "@/db/schema/operation";
import type { Db } from "@/db/types";

// O estado da configuração inicial (`operation_settings`, uma linha só). Linha ausente vale o mesmo que
// `setup_completed_at` nulo: um banco recém-migrado e vazio nasce com a linha (migração 0007), mas os
// testes apagam as tabelas e quem lê não pode depender de a linha existir.
export async function readSetupCompletedAt(db: Db): Promise<Date | null> {
  const [row] = await db
    .select({ completedAt: operationSettings.setupCompletedAt })
    .from(operationSettings)
    .where(eq(operationSettings.id, OPERATION_SETTINGS_ID))
    .limit(1);
  return row?.completedAt ?? null;
}

// Garante que a linha existe e a trava, dentro de uma transação, devolvendo quando a configuração foi
// concluída (nulo = em andamento). É o que serializa a conclusão com as ações que só valem durante a
// configuração: quem conclui trava com `update`, quem exclui ou copia trava com `share` e relê o estado
// já travado (um `DELETE` que começou antes da conclusão termina antes dela; um que começa depois a vê
// concluída e recusa). Fora de transação a trava some no fim do statement.
export async function lockSetupState(
  tx: Db,
  mode: "share" | "update",
): Promise<Date | null> {
  await tx.insert(operationSettings).values({}).onConflictDoNothing();
  const [row] = await tx
    .select({ completedAt: operationSettings.setupCompletedAt })
    .from(operationSettings)
    .where(eq(operationSettings.id, OPERATION_SETTINGS_ID))
    .for(mode);
  return row?.completedAt ?? null;
}
