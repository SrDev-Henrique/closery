import "server-only";

import { eq } from "drizzle-orm";

import { user } from "@/db/schema/auth";
import type { Db } from "@/db/types";
import { notFoundMessage } from "@/features/admin/messages";
import { type AdminResult, fail, ok } from "@/features/admin/result";
import type { Authz } from "@/features/authz/authz";

import { avatarRaceFailure, refuseTakenAvatar } from "./avatarClaim";
import type { SaveAvatarInput } from "./schemas";

/**
 * Grava só o avatar da própria pessoa (ou a remoção dele): o que a Conta edita no diálogo. Não toca no
 * nome nem em `profile_completed_at`, então quem tem um nome que o primeiro acesso recusaria (41 a 60
 * caracteres, P154) troca o avatar do mesmo jeito. Quem é vem do `actor` (a sessão), nunca da entrada.
 *
 * - Pré-checagem: a combinação já é de outra pessoa → `AVATAR_TAKEN`, nada gravado. A própria
 *   combinação da pessoa não conta (regravar o mesmo avatar passa).
 * - Corrida: o índice único recusa o que a pré-checagem não viu (23505) → `AVATAR_RACE`, nada gravado.
 *   As duas regras são as de `avatarClaim.ts`, as mesmas do `saveProfile`.
 * - Remover (`null`) libera a combinação para outra pessoa e nunca desfaz o perfil concluído.
 * - Quem não existe mais (a sessão de um usuário apagado): `NOT_FOUND`, nada gravado.
 */
export async function saveAvatar(
  db: Db,
  actor: Authz,
  input: SaveAvatarInput,
): Promise<AdminResult> {
  const taken = await refuseTakenAvatar(db, actor.userId, input.avatar);
  if (taken) return taken;

  let updated: { id: string }[];
  try {
    updated = await db
      .update(user)
      .set({
        avatarFace: input.avatar?.face ?? null,
        avatarBg: input.avatar?.bg ?? null,
      })
      .where(eq(user.id, actor.userId))
      .returning({ id: user.id });
  } catch (error) {
    const race = avatarRaceFailure(error);
    if (race) return race;
    throw error;
  }

  if (updated.length === 0) return fail("NOT_FOUND", notFoundMessage("pessoa"));
  return ok();
}
