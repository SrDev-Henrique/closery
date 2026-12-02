import "server-only";

import { and, asc, desc, eq, inArray, lte, sql } from "drizzle-orm";

import { user } from "@/db/schema/auth";
import { destination, item } from "@/db/schema/catalog";
import { request, requestItem } from "@/db/schema/requests";
import { sector } from "@/db/schema/sectors";
import type { Db } from "@/db/types";
import { CHOICE_LIST_LIMIT } from "@/features/admin/pagination";
import type { Authz } from "@/features/authz/authz";

import { requestScopeSql } from "./sql";
import type {
  DestinationChoice,
  FilterDestination,
  FilterItem,
  PersonChoice,
  RequestFormChoices,
  StockItemChoice,
} from "./types";

// Destinos para CRIAR: só os ativos.
export async function listActiveDestinations(
  db: Db,
): Promise<DestinationChoice[]> {
  return db
    .select({ id: destination.id, name: destination.name })
    .from(destination)
    .where(eq(destination.active, true))
    .orderBy(sql`lower(${destination.name})`, asc(destination.id))
    .limit(CHOICE_LIST_LIMIT);
}

// Destinos para FILTRAR: todos (solicitações antigas usam os inativos), até CHOICE_LIST_LIMIT. O destino
// escolhido na URL entra no fim quando existe e ficou além do teto, como o item: o teto vale só para as
// opções, nunca para validar o filtro aplicado (P56). Destinos são globais: não há escopo de setor.
export async function listFilterDestinations(
  db: Db,
  selectedDestinationId: string | null,
): Promise<FilterDestination[]> {
  const rows = await db
    .select({
      id: destination.id,
      name: destination.name,
      active: destination.active,
    })
    .from(destination)
    .orderBy(
      desc(destination.active),
      sql`lower(${destination.name})`,
      asc(destination.id),
    )
    .limit(CHOICE_LIST_LIMIT);
  if (
    selectedDestinationId === null ||
    rows.some((row) => row.id === selectedDestinationId)
  ) {
    return rows;
  }

  const [selected] = await db
    .select({
      id: destination.id,
      name: destination.name,
      active: destination.active,
    })
    .from(destination)
    .where(eq(destination.id, selectedDestinationId))
    .limit(1);
  return selected ? [...rows, selected] : rows;
}

// Itens de ESTOQUE ativos de cada setor, na ordem do setor, até 200 por setor
// (`row_number() over (partition by sector_id …)`).
// Contrato (P50): `sectorIds` entra cru, sem checar permissão nem se o setor está ativo; quem chama passa só ids de
// setores ativos e do escopo da pessoa (hoje `RequestsScreen` e `NewHandover`).
export async function listRequestStockItems(
  db: Db,
  sectorIds: readonly string[],
): Promise<Map<string, StockItemChoice[]>> {
  const result = new Map<string, StockItemChoice[]>();
  if (sectorIds.length === 0) return result;

  const ranked = db
    .select({
      id: item.id,
      sectorId: item.sectorId,
      name: item.name,
      unit: item.unit,
      rank: sql<number>`row_number() over (partition by ${item.sectorId} order by ${item.sortOrder}, ${item.createdAt}, ${item.id})`
        .mapWith(Number)
        .as("rank"),
    })
    .from(item)
    .where(
      and(
        inArray(item.sectorId, [...sectorIds]),
        eq(item.kind, "stock"),
        eq(item.active, true),
      ),
    )
    .as("ranked");

  const rows = await db
    .select({
      id: ranked.id,
      sectorId: ranked.sectorId,
      name: ranked.name,
      unit: ranked.unit,
    })
    .from(ranked)
    .where(lte(ranked.rank, CHOICE_LIST_LIMIT))
    .orderBy(asc(ranked.sectorId), asc(ranked.rank));

  for (const row of rows) {
    const list = result.get(row.sectorId) ?? [];
    list.push({ id: row.id, name: row.name, unit: row.unit });
    result.set(row.sectorId, list);
  }
  return result;
}

// Setor → destino ATIVO mais usado nas solicitações dele (contagem desc, uso
// mais recente desc, id). Setor sem histórico não entra no mapa.
// Contrato (P50): `sectorIds` entra cru, como em `listRequestStockItems`.
export async function mostUsedDestinations(
  db: Db,
  sectorIds: readonly string[],
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  if (sectorIds.length === 0) return result;

  const usage = db
    .select({
      sectorId: request.sectorId,
      destinationId: destination.id,
      uses: sql<number>`count(*)`.mapWith(Number).as("uses"),
      lastUsed: sql`max(${request.createdAt})`.as("last_used"),
    })
    .from(request)
    .innerJoin(destination, eq(destination.id, request.destinationId))
    .where(
      and(
        inArray(request.sectorId, [...sectorIds]),
        eq(destination.active, true),
      ),
    )
    .groupBy(request.sectorId, destination.id)
    .as("usage");

  const rows = await db
    .selectDistinctOn([usage.sectorId], {
      sectorId: usage.sectorId,
      destinationId: usage.destinationId,
    })
    .from(usage)
    .orderBy(
      asc(usage.sectorId),
      desc(usage.uses),
      desc(usage.lastUsed),
      asc(usage.destinationId),
    );

  for (const row of rows) result.set(row.sectorId, row.destinationId);
  return result;
}

// F4-21: destinos ativos uma vez e, por setor, os itens de estoque e o destino
// padrão (o mais usado, se estiver entre as opções; senão, ou sem histórico, o
// primeiro ativo; sem ativos, null = "Outro"). Ids vazios: só os destinos.
// Contrato (P50): `sectorIds` entra cru, como em `listRequestStockItems`: o chamador filtra pelos setores ativos e
// do escopo da pessoa antes.
export async function getRequestFormChoices(
  db: Db,
  sectorIds: readonly string[],
): Promise<RequestFormChoices> {
  const destinations = await listActiveDestinations(db);
  if (sectorIds.length === 0) return { destinations, bySector: {} };

  const [stock, mostUsed] = await Promise.all([
    listRequestStockItems(db, sectorIds),
    mostUsedDestinations(db, sectorIds),
  ]);
  const fallback = destinations[0]?.id ?? null;
  const bySector: RequestFormChoices["bySector"] = {};
  for (const sectorId of sectorIds) {
    const used = mostUsed.get(sectorId);
    bySector[sectorId] = {
      stockItems: stock.get(sectorId) ?? [],
      defaultDestinationId:
        used !== undefined && destinations.some((d) => d.id === used)
          ? used
          : fallback,
    };
  }
  return { destinations, bySector };
}

// Quem criou solicitações no escopo (setor escolhido ou todos; só setores
// ativos), SEM aplicar os outros filtros.
export async function listRequestCreators(
  db: Db,
  actor: Authz,
  sectorId: string | null,
): Promise<PersonChoice[]> {
  return db
    .select({ id: user.id, name: user.name })
    .from(request)
    .innerJoin(user, eq(user.id, request.createdBy))
    .where(requestScopeSql(actor, sectorId))
    .groupBy(user.id, user.name)
    .orderBy(sql`lower(${user.name})`, asc(user.id))
    .limit(CHOICE_LIST_LIMIT);
}

// Itens para FILTRAR: os que aparecem em solicitações do escopo (setor
// escolhido ou todos; só setores ativos), com o nome e a unidade do snapshot da
// solicitação mais recente e o nome do setor do item. O item escolhido na URL entra no fim quando existe
// no mesmo escopo e ficou além do teto: o teto vale só para as opções, nunca
// para validar o filtro aplicado.
export async function listFilterItems(
  db: Db,
  actor: Authz,
  sectorId: string | null,
  selectedItemId: string | null,
): Promise<FilterItem[]> {
  // O DISTINCT ON fica numa subconsulta: ordenar por nome fora dela não pode
  // mudar qual linha de cada item é a "mais recente".
  const latest = db
    .selectDistinctOn([requestItem.itemId], {
      id: requestItem.itemId,
      name: requestItem.itemNameSnapshot,
      unit: requestItem.itemUnitSnapshot,
      sectorName: sector.name,
    })
    .from(requestItem)
    .innerJoin(request, eq(request.id, requestItem.requestId))
    .innerJoin(item, eq(item.id, requestItem.itemId))
    .innerJoin(sector, eq(sector.id, item.sectorId))
    .where(requestScopeSql(actor, sectorId))
    .orderBy(asc(requestItem.itemId), desc(request.createdAt), desc(request.id))
    .as("latest_items");

  const rows = await db
    .select({
      id: latest.id,
      name: latest.name,
      unit: latest.unit,
      sectorName: latest.sectorName,
    })
    .from(latest)
    .orderBy(sql`lower(${latest.name})`, asc(latest.id))
    .limit(CHOICE_LIST_LIMIT);
  if (
    selectedItemId === null ||
    rows.some((row) => row.id === selectedItemId)
  ) {
    return rows;
  }

  const [selected] = await db
    .select({
      id: latest.id,
      name: latest.name,
      unit: latest.unit,
      sectorName: latest.sectorName,
    })
    .from(latest)
    .where(eq(latest.id, selectedItemId))
    .limit(1);
  return selected ? [...rows, selected] : rows;
}
