import "server-only";

import { and, eq, isNull } from "drizzle-orm";

import {
  OPERATION_SETTINGS_ID,
  operationSettings,
} from "@/db/schema/operation";
import type { Db } from "@/db/types";
import {
  type AdminResult,
  type FieldErrors,
  fail,
  ok,
} from "@/features/admin/result";
import { lockSetupState } from "./setupState";
import { loadValidationSnapshot } from "./snapshot";
import { type SetupPending, setupPendings } from "./validation";

// Primeira mensagem de cada etapa com pendência (a tela mostra uma por etapa, no stepper e na Revisão).
function pendingFieldErrors(pendings: readonly SetupPending[]): FieldErrors {
  const errors: FieldErrors = {};
  for (const pending of pendings) {
    errors[pending.step] ??= pending.message;
  }
  return errors;
}

/**
 * Conclui a configuração inicial: grava `setup_completed_at` UMA vez e libera o Closery para a equipe.
 *
 * - Revalida TUDO no servidor, com a mesma `setupPendings` da tela, sobre o que está no banco AGORA (uma
 *   pendência bloqueia: `SETUP_INCOMPLETE`, com a primeira mensagem e a de cada etapa em `fieldErrors`). A
 *   regra é a da administração: só contam setor ativo e, dele, turno e item ativos; destino ativo (P26).
 * - Idempotente: já concluída (dois cliques, duas abas, uma chamada repetida) devolve `ok` sem tocar na data
 *   nem revalidar. A data original nunca é regravada (o `UPDATE` ainda exige `setup_completed_at IS NULL`).
 * - Tudo na mesma transação, com a linha da configuração travada (`FOR UPDATE`): duas conclusões seguidas
 *   são atendidas uma depois da outra, e uma exclusão ou cópia em andamento (que a trava com `FOR SHARE`)
 *   termina antes da conclusão ou a encontra já concluída.
 */
export async function completeSetup(db: Db, now: Date): Promise<AdminResult> {
  return db.transaction(async (tx) => {
    if ((await lockSetupState(tx, "update")) !== null) return ok();

    const pendings = setupPendings(await loadValidationSnapshot(tx));
    const first = pendings[0];
    if (first !== undefined) {
      return fail(
        "SETUP_INCOMPLETE",
        first.message,
        pendingFieldErrors(pendings),
      );
    }

    await tx
      .update(operationSettings)
      .set({ setupCompletedAt: now, updatedAt: now })
      .where(
        and(
          eq(operationSettings.id, OPERATION_SETTINGS_ID),
          isNull(operationSettings.setupCompletedAt),
        ),
      );
    return ok();
  });
}
