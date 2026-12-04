import "server-only";

import { and, asc, eq } from "drizzle-orm";

import { destination, type ItemKind, item, shift } from "@/db/schema/catalog";
import { sector } from "@/db/schema/sectors";
import type { Db } from "@/db/types";
import { fromDbTime } from "@/features/admin/timeOfDay";
import type { SectorColor } from "@/features/sectors/colors";

// O que o tour da demonstração mostra além do `SetupSnapshot`: os registros DESATIVADOS, para a tela oferecer o
// "Reativar" (o snapshot só traz o que está ativo, e "Desativar" some com o registro da etapa). Depois da configuração
// nada se exclui (as actions de excluir recusam com `SETUP_COMPLETED`): desativar e reativar são o jeito de mexer.
// Turno e item só entram quando o SETOR deles está ativo (a aba do setor é onde a tela os mostra: reativar o setor
// primeiro traz o que ele tinha). As listas têm teto (`INACTIVE_LIMIT`): a demonstração não acumula desativados
// (o reset diário restaura tudo), então o teto nunca corta de verdade; ele só garante que a leitura é limitada.
export const INACTIVE_LIMIT = 100;

export type InactiveSector = { id: string; name: string; color: SectorColor };

export type InactiveShift = {
  id: string;
  sectorId: string;
  name: string;
  /** "HH:mm". */
  startsAt: string;
  endsAt: string;
};

export type InactiveItem = {
  id: string;
  sectorId: string;
  name: string;
  unit: string;
  kind: ItemKind;
};

export type InactiveDestination = { id: string; name: string };

export type InactiveCatalog = {
  sectors: InactiveSector[];
  shifts: InactiveShift[];
  items: InactiveItem[];
  destinations: InactiveDestination[];
};

export const EMPTY_INACTIVE_CATALOG: InactiveCatalog = {
  sectors: [],
  shifts: [],
  items: [],
  destinations: [],
};

const SECTOR_ORDER = [asc(sector.createdAt), asc(sector.id)] as const;

export async function loadInactiveCatalog(db: Db): Promise<InactiveCatalog> {
  const [sectors, shifts, items, destinations] = await Promise.all([
    db
      .select({ id: sector.id, name: sector.name, color: sector.color })
      .from(sector)
      .where(eq(sector.active, false))
      .orderBy(...SECTOR_ORDER)
      .limit(INACTIVE_LIMIT),
    db
      .select({
        id: shift.id,
        sectorId: shift.sectorId,
        name: shift.name,
        startsAt: shift.startsAt,
        endsAt: shift.endsAt,
      })
      .from(shift)
      .innerJoin(sector, eq(shift.sectorId, sector.id))
      .where(and(eq(shift.active, false), eq(sector.active, true)))
      .orderBy(
        ...SECTOR_ORDER,
        asc(shift.sortOrder),
        asc(shift.createdAt),
        asc(shift.id),
      )
      .limit(INACTIVE_LIMIT),
    db
      .select({
        id: item.id,
        sectorId: item.sectorId,
        name: item.name,
        unit: item.unit,
        kind: item.kind,
      })
      .from(item)
      .innerJoin(sector, eq(item.sectorId, sector.id))
      .where(and(eq(item.active, false), eq(sector.active, true)))
      .orderBy(
        ...SECTOR_ORDER,
        asc(item.sortOrder),
        asc(item.createdAt),
        asc(item.id),
      )
      .limit(INACTIVE_LIMIT),
    db
      .select({ id: destination.id, name: destination.name })
      .from(destination)
      .where(eq(destination.active, false))
      .orderBy(asc(destination.createdAt), asc(destination.id))
      .limit(INACTIVE_LIMIT),
  ]);

  return {
    sectors,
    shifts: shifts.map((row) => ({
      ...row,
      startsAt: fromDbTime(row.startsAt),
      endsAt: fromDbTime(row.endsAt),
    })),
    items,
    destinations,
  };
}
