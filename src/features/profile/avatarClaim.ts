import "server-only";

import { and, eq, ne } from "drizzle-orm";

import { user } from "@/db/schema/auth";
import type { Db } from "@/db/types";
import { constraintOf, isUniqueViolation } from "@/features/admin/dbErrors";
import { type AdminFailure, fail } from "@/features/admin/result";
import type { StoredAvatar } from "@/lib/avatarParts";

import { AVATAR_RACE_MESSAGE, AVATAR_TAKEN_MESSAGE } from "./messages";

// O que `saveProfile` (primeiro acesso) e `saveAvatar` (a Conta) dividem: a regra de que uma combinação
// (rosto + fundo) é de uma pessoa só, na pré-checagem e na corrida. As duas gravações chamam as mesmas
// duas funções, então a recusa e a mensagem nunca divergem.

// O índice único do banco (migração 0006) que garante uma combinação (rosto + fundo) por pessoa.
export const AVATAR_COMBO_INDEX = "user_avatar_combo_unique";

/**
 * Pré-checagem: a combinação já é de OUTRA pessoa? A própria combinação de quem salva não conta
 * (regravar o mesmo avatar passa), e quem está desativado conta (o índice único conta). Devolve a
 * recusa `AVATAR_TAKEN` (no campo `avatar`) ou `null` se a combinação está livre. Sem avatar
 * (`null`) nunca é recusado: remover libera a combinação.
 */
export async function refuseTakenAvatar(
  db: Db,
  actorId: string,
  avatar: StoredAvatar | null,
): Promise<AdminFailure | null> {
  if (avatar === null) return null;
  const [rival] = await db
    .select({ id: user.id })
    .from(user)
    .where(
      and(
        eq(user.avatarFace, avatar.face),
        eq(user.avatarBg, avatar.bg),
        ne(user.id, actorId),
      ),
    )
    .limit(1);
  return rival
    ? fail("AVATAR_TAKEN", AVATAR_TAKEN_MESSAGE, {
        avatar: AVATAR_TAKEN_MESSAGE,
      })
    : null;
}

/**
 * Corrida: duas pessoas passam na pré-checagem com a mesma combinação e o índice único deixa uma e
 * recusa a outra (23505). Traduz só essa violação, a do índice da combinação, em `AVATAR_RACE` (no campo
 * `avatar`); qualquer outro erro (outra constraint, o banco fora) devolve `null` e quem chama o deixa
 * subir para o runner, que o registra e responde `INTERNAL`.
 */
export function avatarRaceFailure(error: unknown): AdminFailure | null {
  if (isUniqueViolation(error) && constraintOf(error) === AVATAR_COMBO_INDEX) {
    return fail("AVATAR_RACE", AVATAR_RACE_MESSAGE, {
      avatar: AVATAR_RACE_MESSAGE,
    });
  }
  return null;
}
