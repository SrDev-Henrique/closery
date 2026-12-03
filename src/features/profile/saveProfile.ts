import "server-only";

import { and, eq, ne, sql } from "drizzle-orm";

import { user } from "@/db/schema/auth";
import type { Db } from "@/db/types";
import { constraintOf, isUniqueViolation } from "@/features/admin/dbErrors";
import { notFoundMessage } from "@/features/admin/messages";
import { type AdminResult, fail, ok } from "@/features/admin/result";
import type { Authz } from "@/features/authz/authz";

import { AVATAR_RACE_MESSAGE, AVATAR_TAKEN_MESSAGE } from "./messages";
import type { SaveProfileInput } from "./schemas";

// O índice único do banco (migração 0006) que garante uma combinação (rosto + fundo) por pessoa.
export const AVATAR_COMBO_INDEX = "user_avatar_combo_unique";

/**
 * Grava o perfil da própria pessoa: nome e avatar (ou a remoção dele). Quem é vem do `actor` (a
 * sessão), nunca da entrada. `firstTime` diz que esta foi a primeira vez que o perfil foi concluído:
 * a action usa para levar ao Início.
 *
 * - Pré-checagem: a combinação já é de outra pessoa → `AVATAR_TAKEN`, nada gravado. A própria
 *   combinação da pessoa não conta (regravar o mesmo avatar passa).
 * - Corrida: duas pessoas passam na pré-checagem com a mesma combinação; o índice único deixa uma e
 *   recusa a outra (23505) → `AVATAR_RACE`, nada gravado.
 * - `profile_completed_at` só é gravado na primeira vez (`coalesce`) e nunca volta a nulo; remover o
 *   avatar não desfaz o perfil concluído.
 */
export async function saveProfile(
  db: Db,
  now: Date,
  actor: Authz,
  input: SaveProfileInput,
): Promise<AdminResult<{ firstTime: boolean }>> {
  const [me] = await db
    .select({ profileCompletedAt: user.profileCompletedAt })
    .from(user)
    .where(eq(user.id, actor.userId))
    .limit(1);
  if (!me) return fail("NOT_FOUND", notFoundMessage("pessoa"));

  if (input.avatar !== null) {
    const [rival] = await db
      .select({ id: user.id })
      .from(user)
      .where(
        and(
          eq(user.avatarFace, input.avatar.face),
          eq(user.avatarBg, input.avatar.bg),
          ne(user.id, actor.userId),
        ),
      )
      .limit(1);
    if (rival) {
      return fail("AVATAR_TAKEN", AVATAR_TAKEN_MESSAGE, {
        avatar: AVATAR_TAKEN_MESSAGE,
      });
    }
  }

  try {
    await db
      .update(user)
      .set({
        name: input.name,
        avatarFace: input.avatar?.face ?? null,
        avatarBg: input.avatar?.bg ?? null,
        // `timestamp` sem fuso, em UTC como o resto das colunas do Better Auth: o ISO com `Z` vira a
        // hora de parede UTC (um `Date` cru entraria no fuso do processo).
        profileCompletedAt: sql<Date>`coalesce(${user.profileCompletedAt}, ${now.toISOString()}::timestamp)`,
      })
      .where(eq(user.id, actor.userId));
  } catch (error) {
    if (
      isUniqueViolation(error) &&
      constraintOf(error) === AVATAR_COMBO_INDEX
    ) {
      return fail("AVATAR_RACE", AVATAR_RACE_MESSAGE, {
        avatar: AVATAR_RACE_MESSAGE,
      });
    }
    throw error;
  }

  return ok({ firstTime: me.profileCompletedAt === null });
}
