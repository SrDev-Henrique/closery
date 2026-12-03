import "server-only";

import { and, asc, count, eq, sql } from "drizzle-orm";

import { destination, type ItemKind, item, shift } from "@/db/schema/catalog";
import { sector } from "@/db/schema/sectors";
import type { Db } from "@/db/types";
import {
  listPendingInvites,
  type PendingInviteRow,
} from "@/features/admin/teamInvites";
import { fromDbTime } from "@/features/admin/timeOfDay";
import {
  type SectorColor,
  suggestSectorColor,
} from "@/features/sectors/colors";

import type { SetupSectorCounts, SetupValidationSnapshot } from "./validation";

// Tetos das listas da tela: o que passa deles vem como `truncated` (a tela diz "Mostrando N de M"), nunca
// um corte em silêncio. Os setores não têm teto (o conjunto é pequeno por natureza e não cresce com o uso, e
// a validação precisa de todos); os números de cada setor e dos destinos vêm do SQL, exatos mesmo com a lista
// cortada.
export const SETUP_LIST_LIMITS = {
  shifts: 500,
  items: 1000,
  destinations: 200,
} as const;

export type SetupSector = SetupSectorCounts & { color: SectorColor };

export type SetupShift = {
  id: string;
  sectorId: string;
  name: string;
  /** "HH:mm". */
  startsAt: string;
  endsAt: string;
  sortOrder: number;
};

export type SetupItem = {
  id: string;
  sectorId: string;
  name: string;
  unit: string;
  kind: ItemKind;
  sortOrder: number;
};

export type SetupDestination = { id: string; name: string };

// O convite pendente, sem o link: o banco guarda só o hash do token, então o link existe uma vez só, na
// resposta de `createInviteAction`. Depois de recarregar a tela, a pessoa vê o convite e pode cancelá-lo.
export type SetupInvite = Pick<
  PendingInviteRow,
  | "id"
  | "inviteeLabel"
  | "role"
  | "sectorName"
  | "sectorColor"
  | "expiresAt"
  | "createdAt"
>;

export type SetupSnapshot = SetupValidationSnapshot & {
  /** Em ordem de criação (o setor novo entra no fim), com a cor e os números de turnos e itens ativos. */
  sectors: SetupSector[];
  /** Por setor (na ordem dos setores), na ordem da lista do setor. */
  shifts: SetupShift[];
  items: SetupItem[];
  /** Em ordem de criação. */
  destinations: SetupDestination[];
  /** Os convites pendentes, do mais novo ao mais antigo. */
  invites: SetupInvite[];
  inviteCount: number;
  /** A cor que o formulário de setor novo já traz marcada (a menos usada). */
  suggestedColor: SectorColor;
  /** A lista tem mais do que veio (teto de `SETUP_LIST_LIMITS` ou da página de convites). */
  truncated: {
    shifts: boolean;
    items: boolean;
    destinations: boolean;
    invites: boolean;
  };
};

// Subconsultas correlacionadas escritas com a tabela "sector" por extenso (library-docs §5). "Ativo" como no
// resto da administração: só turno e item ativos contam (P26).
function activeShiftCountSql() {
  return sql<number>`(
    select count(*)::int from "shift" s
    where s.sector_id = "sector"."id" and s.active
  )`;
}

function activeItemCountSql() {
  return sql<number>`(
    select count(*)::int from "item" i
    where i.sector_id = "sector"."id" and i.active
  )`;
}

const SECTOR_ORDER = [asc(sector.createdAt), asc(sector.id)] as const;

// Os setores ativos com os números que decidem a validação (SQL, nunca soma em JS) e a cor.
async function loadSetupSectors(db: Db): Promise<SetupSector[]> {
  return db
    .select({
      id: sector.id,
      name: sector.name,
      color: sector.color,
      shiftCount: activeShiftCountSql(),
      itemCount: activeItemCountSql(),
    })
    .from(sector)
    .where(eq(sector.active, true))
    .orderBy(...SECTOR_ORDER);
}

async function countActiveDestinations(db: Db): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(destination)
    .where(eq(destination.active, true));
  return row?.total ?? 0;
}

/**
 * O que a validação lê, direto do banco. É o que `completeSetup` revalida no servidor (dentro da transação):
 * sem teto nas listas, só números, e com o mesmo filtro de "ativo" da tela.
 */
export async function loadValidationSnapshot(
  db: Db,
): Promise<SetupValidationSnapshot> {
  const [sectors, destinationCount] = await Promise.all([
    loadSetupSectors(db),
    countActiveDestinations(db),
  ]);
  return {
    sectors: sectors.map(({ id, name, shiftCount, itemCount }) => ({
      id,
      name,
      shiftCount,
      itemCount,
    })),
    destinationCount,
  };
}

/**
 * Tudo que a tela de Configuração precisa, numa leitura (a sessão e o `now` vêm de fora; chame dentro de
 * <Suspense>). Só o que conta para a operação: setor ativo e, dele, turnos e itens ativos; destinos ativos.
 * As listas têm teto e dizem quando passaram dele (`truncated`); os números vêm do SQL.
 */
export async function loadSetupSnapshot(
  db: Db,
  now: Date,
): Promise<SetupSnapshot> {
  const [
    sectors,
    shiftRows,
    itemRows,
    destinationRows,
    destinationCount,
    invitePage,
  ] = await Promise.all([
    loadSetupSectors(db),
    db
      .select({
        id: shift.id,
        sectorId: shift.sectorId,
        name: shift.name,
        startsAt: shift.startsAt,
        endsAt: shift.endsAt,
        sortOrder: shift.sortOrder,
      })
      .from(shift)
      .innerJoin(sector, eq(shift.sectorId, sector.id))
      .where(and(eq(shift.active, true), eq(sector.active, true)))
      .orderBy(
        ...SECTOR_ORDER,
        asc(shift.sortOrder),
        asc(shift.createdAt),
        asc(shift.id),
      )
      .limit(SETUP_LIST_LIMITS.shifts + 1),
    db
      .select({
        id: item.id,
        sectorId: item.sectorId,
        name: item.name,
        unit: item.unit,
        kind: item.kind,
        sortOrder: item.sortOrder,
      })
      .from(item)
      .innerJoin(sector, eq(item.sectorId, sector.id))
      .where(and(eq(item.active, true), eq(sector.active, true)))
      .orderBy(
        ...SECTOR_ORDER,
        asc(item.sortOrder),
        asc(item.createdAt),
        asc(item.id),
      )
      .limit(SETUP_LIST_LIMITS.items + 1),
    db
      .select({ id: destination.id, name: destination.name })
      .from(destination)
      .where(eq(destination.active, true))
      .orderBy(asc(destination.createdAt), asc(destination.id))
      .limit(SETUP_LIST_LIMITS.destinations + 1),
    countActiveDestinations(db),
    listPendingInvites(db, { page: 1 }, now),
  ]);

  return {
    sectors,
    shifts: shiftRows.slice(0, SETUP_LIST_LIMITS.shifts).map((row) => ({
      ...row,
      startsAt: fromDbTime(row.startsAt),
      endsAt: fromDbTime(row.endsAt),
    })),
    items: itemRows.slice(0, SETUP_LIST_LIMITS.items),
    destinations: destinationRows.slice(0, SETUP_LIST_LIMITS.destinations),
    destinationCount,
    invites: invitePage.rows.map(
      ({
        id,
        inviteeLabel,
        role,
        sectorName,
        sectorColor,
        expiresAt,
        createdAt,
      }) => ({
        id,
        inviteeLabel,
        role,
        sectorName,
        sectorColor,
        expiresAt,
        createdAt,
      }),
    ),
    inviteCount: invitePage.total,
    suggestedColor: suggestSectorColor(sectors.map((row) => row.color)),
    truncated: {
      shifts: shiftRows.length > SETUP_LIST_LIMITS.shifts,
      items: itemRows.length > SETUP_LIST_LIMITS.items,
      destinations: destinationRows.length > SETUP_LIST_LIMITS.destinations,
      invites: invitePage.total > invitePage.rows.length,
    },
  };
}
