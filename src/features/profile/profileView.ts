import "server-only";

import { eq, sql } from "drizzle-orm";

import { user } from "@/db/schema/auth";
import { sector } from "@/db/schema/sectors";
import type { Db } from "@/db/types";
import type { Authz } from "@/features/authz/authz";
import type { SectorColor } from "@/features/sectors/colors";
import {
  type AvatarCombo,
  comboFromStored,
  type StoredAvatar,
} from "@/lib/avatarParts";
import type { Role } from "@/lib/roles";

import { listTakenCombos } from "./takenCombos";

/** Tudo que o formulário de perfil (a tela de primeiro acesso e o cartão da Conta) precisa saber. */
export type ProfileFormData = {
  name: string;
  email: string;
  role: Role;
  /** O setor do operador (nome e cor); o admin não tem setor. */
  sector: { name: string; color: SectorColor } | null;
  /** O administrador mais antigo da conta: a nota dele diz "primeiro administrador". */
  firstAdmin: boolean;
  /** O avatar gravado, ou `null` (sem avatar, ou valor fora do catálogo). */
  avatar: AvatarCombo | null;
  /** As combinações de OUTRAS pessoas (as cores bloqueadas), só combinações. */
  taken: StoredAvatar[];
};

/**
 * Lê o que o formulário de perfil mostra, tudo da própria pessoa (`actor`) e da equipe só como
 * combinações de avatar. Devolve `null` se a pessoa não existe mais (a sessão cai antes).
 */
export async function loadProfileFormData(
  db: Db,
  actor: Authz,
): Promise<ProfileFormData | null> {
  const [row] = await db
    .select({
      name: user.name,
      email: user.email,
      role: user.role,
      avatarFace: user.avatarFace,
      avatarBg: user.avatarBg,
      sectorName: sector.name,
      sectorColor: sector.color,
      // Ninguém foi criado antes dela: é a primeira conta (o administrador do primeiro acesso). O
      // "user"."created_at" de fora vai por extenso: numa subconsulta de uma tabela só o Drizzle não
      // qualifica a coluna e ela cairia na própria subconsulta (library-docs §5).
      isOldest: sql<boolean>`not exists (select 1 from "user" "earlier" where "earlier"."created_at" < "user"."created_at")`,
    })
    .from(user)
    .leftJoin(sector, eq(sector.id, user.sectorId))
    .where(eq(user.id, actor.userId))
    .limit(1);
  if (!row) return null;

  const taken = await listTakenCombos(db, actor.userId);
  const avatar =
    row.avatarFace !== null && row.avatarBg !== null
      ? comboFromStored(row.avatarFace, row.avatarBg)
      : null;

  return {
    name: row.name,
    email: row.email,
    role: row.role,
    // O admin não tem setor (vê todos), mesmo que o banco guarde um (como `toAuthz`).
    sector:
      row.role === "operator" && row.sectorName !== null && row.sectorColor
        ? { name: row.sectorName, color: row.sectorColor }
        : null,
    firstAdmin: row.role === "admin" && row.isOldest,
    avatar,
    taken,
  };
}
