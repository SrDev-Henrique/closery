import "server-only";

import { asc, eq, isNull, sql } from "drizzle-orm";

import { user } from "@/db/schema/auth";
import { sector } from "@/db/schema/sectors";
import type { Db } from "@/db/types";
import type { SectorColor } from "@/features/sectors/colors";
import { HUB_TEAM_AVATARS } from "./hubLimits";
import { CHOICE_LIST_LIMIT } from "./pagination";

// O que o hub de /admin mostra além das contagens (`overview.ts`, que o Início também usa e por isso não
// cresce): as cores dos setores ativos (as bolinhas do cartão Setores) e os ids das primeiras pessoas ativas
// (a pilha de avatares do cartão Equipe; o limite, `HUB_TEAM_AVATARS`, mora em `hubLimits.ts`).
export type AdminHubExtras = {
  // Uma cor por setor ativo, na ordem alfabética do nome (cores repetidas aparecem repetidas).
  sectorColors: SectorColor[];
  // Até HUB_TEAM_AVATARS ids de pessoas ativas, na ordem alfabética do nome.
  teamIds: string[];
};

// Duas leituras pequenas e independentes, em paralelo. Os dois `orderBy` fecham no id: nome igual não muda a
// ordem de uma carga para a outra. A lista de cores tem o teto das listas de escolha (`CHOICE_LIST_LIMIT`).
export async function getAdminHubExtras(db: Db): Promise<AdminHubExtras> {
  const [sectors, people] = await Promise.all([
    db
      .select({ color: sector.color })
      .from(sector)
      .where(eq(sector.active, true))
      .orderBy(sql`lower(${sector.name})`, asc(sector.id))
      .limit(CHOICE_LIST_LIMIT),
    db
      .select({ id: user.id })
      .from(user)
      .where(isNull(user.deactivatedAt))
      .orderBy(sql`lower(${user.name})`, asc(user.id))
      .limit(HUB_TEAM_AVATARS),
  ]);
  return {
    sectorColors: sectors.map((row) => row.color),
    teamIds: people.map((row) => row.id),
  };
}
