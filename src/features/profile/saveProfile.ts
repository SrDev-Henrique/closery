import "server-only";

import { eq, sql } from "drizzle-orm";

import { user } from "@/db/schema/auth";
import type { Db } from "@/db/types";
import { notFoundMessage } from "@/features/admin/messages";
import { type AdminResult, fail, ok } from "@/features/admin/result";
import type { Authz } from "@/features/authz/authz";

import { avatarRaceFailure, refuseTakenAvatar } from "./avatarClaim";
import type { SaveProfileInput } from "./schemas";

/**
 * Grava o perfil da própria pessoa: nome e avatar (ou a remoção dele). Quem é vem do `actor` (a
 * sessão), nunca da entrada. `firstTime` diz que esta foi a primeira vez que o perfil foi concluído:
 * a action usa para levar ao Início. É a gravação do primeiro acesso: depois dele só o avatar muda, em
 * Conta (`saveAvatar`).
 *
 * - Pré-checagem: a combinação já é de outra pessoa → `AVATAR_TAKEN`, nada gravado. A própria
 *   combinação da pessoa não conta (regravar o mesmo avatar passa).
 * - Corrida: duas pessoas passam na pré-checagem com a mesma combinação; o índice único deixa uma e
 *   recusa a outra (23505) → `AVATAR_RACE`, nada gravado. As duas regras são as de `avatarClaim.ts`.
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

  const taken = await refuseTakenAvatar(db, actor.userId, input.avatar);
  if (taken) return taken;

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
    const race = avatarRaceFailure(error);
    if (race) return race;
    throw error;
  }

  return ok({ firstTime: me.profileCompletedAt === null });
}
