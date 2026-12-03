import "server-only";

import { and, asc, isNotNull, ne } from "drizzle-orm";

import { user } from "@/db/schema/auth";
import type { Db } from "@/db/types";
import type { StoredAvatar } from "@/lib/avatarParts";

// Há uma combinação por pessoa, então a lista é do tamanho da equipe (dezenas); o teto é só uma
// trava contra uma tabela fora do esperado. Passando dele, a tela ainda acerta: o servidor recusa
// a combinação em uso (AVATAR_TAKEN) mesmo que a tela não a tenha bloqueado.
export const TAKEN_COMBOS_LIMIT = 5000;

/**
 * As combinações (rosto + fundo) que OUTRAS pessoas já usam: é o que o editor precisa para bloquear
 * as cores ("EM USO"). Só combinações: nenhum nome, id ou e-mail sai daqui. A combinação da própria
 * pessoa fica de fora (ela pode manter ou regravar o que já tem). Quem está desativado continua na
 * lista: o índice único do banco também conta a combinação dele.
 */
export async function listTakenCombos(
  db: Db,
  actorId: string,
): Promise<StoredAvatar[]> {
  const rows = await db
    .select({ face: user.avatarFace, bg: user.avatarBg })
    .from(user)
    .where(
      and(
        isNotNull(user.avatarFace),
        isNotNull(user.avatarBg),
        ne(user.id, actorId),
      ),
    )
    .orderBy(asc(user.avatarFace), asc(user.avatarBg))
    .limit(TAKEN_COMBOS_LIMIT);

  return rows.flatMap(({ face, bg }) =>
    face !== null && bg !== null ? [{ face, bg }] : [],
  );
}
