// Estado visual do Dashboard: pessoas, turnos, itens e números inventados.
//
// "Com dados": duas famílias de item no setor do estado (dois de controle e dois de estoque) e 14 dias de passagens
// entregues (os 7 do período do /dashboard e os 7 do anterior, para a variação), nos três turnos de cada dia, com a
// contagem de cada item. "Sem dados": o setor sem nenhum par de turno esperado. Nenhum dos dois deixa nada para o
// próximo estado (o `resetVariable` apaga as passagens e os itens que o "Com dados" cria e devolve o `kind` e a
// `unit` dos itens base).
import { and, eq, sql } from "drizzle-orm";

import { item, shift } from "@/db/schema/catalog";
import { handover, handoverItem } from "@/db/schema/handovers";
import { addDays } from "@/features/handovers/saoPaulo";

import {
  insertHandover,
  insertItem,
  insertRequest,
} from "../../../../test/fixtures";
import {
  DASHBOARD_ITEMS,
  VISUAL_PEOPLE,
  VISUAL_TEXTS,
} from "../../vocabulary.mjs";
import {
  destinationIdByName,
  type SeedDb,
  saoPauloAt,
  saoPauloDate,
  sectorIdByName,
  userIdByEmail,
} from "../world";
import type { StateContext, StateSeeder } from "./index";

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
// 7 dias do período (hoje e os 6 antes) e os 7 do período anterior.
const WINDOW_DAYS = 14;

// Os pares (dia, turno) em que não houve passagem. O dia é "quantos dias atrás" (0 = hoje) e o turno é a posição no
// setor (0 = o primeiro). O dia 3 e o dia 10 não têm passagem nenhuma (o gráfico de estoque mostra o dia vazio); os
// outros pares viram "sem passagem" na lista.
const OFF_DAYS = new Set([3, 10]);
const SKIPPED_PAIRS = new Set(["1:2", "4:0", "6:1", "12:1"]);
// As entregues que ninguém confirmou e que já têm uma entrega depois: "não confirmadas". A mais recente de todas fica
// entregue também (a "aguardando"), sem estar nesta lista.
const UNCONFIRMED_PAIRS = new Set(["2:0", "5:2", "8:1"]);

// Contagem de cada item de controle por [item][dias atrás][turno]: o primeiro sobe do período anterior para o atual e o
// segundo cai, e o primeiro turno conta mais que os outros.
const CONTROL_COUNTS: readonly (readonly (readonly number[])[])[] = [
  [
    [4, 3, 2],
    [5, 3, 2],
    [6, 4, 1],
    [5, 2, 3],
    [4, 3, 2],
    [7, 4, 3],
    [5, 2, 0],
    [3, 2, 1],
    [2, 3, 2],
    [4, 1, 0],
    [3, 2, 1],
    [2, 0, 3],
    [3, 1, 2],
    [1, 2, 0],
  ],
  [
    [2, 1, 0],
    [2, 2, 1],
    [2, 3, 1],
    [2, 1, 1],
    [1, 2, 3],
    [3, 1, 2],
    [2, 2, 3],
    [3, 2, 2],
    [2, 4, 1],
    [3, 2, 1],
    [4, 1, 3],
    [2, 3, 2],
    [3, 2, 1],
    [1, 3, 4],
  ],
];

// O nível de cada item de estoque ao fim do dia, por [item][dias atrás]: o último turno do dia conta o nível, e os
// turnos de antes contam um e dois a mais (o estoque cai ao longo do dia). O segundo item só existe nos últimos 5
// dias (entrou no catálogo depois): antes disso o dia fica sem contagem dele.
const STOCK_LEVELS: readonly (readonly number[])[] = [
  [8, 9, 11, 12, 10, 14, 13, 12, 15, 14, 12, 16, 15, 18],
  [5, 8, 4, 8, 7],
];

type SeededItem = {
  id: string;
  name: string;
  unit: string;
  kind: "control" | "stock";
};
type Turn = { id: string; name: string; startsAt: string; endsAt: string };
type Pair = { day: number; index: number; turn: Turn; date: string; end: Date };

/**
 * Os itens do setor do estado: o segundo item base vira estoque (na unidade do vocabulário), os outros ficam de
 * controle, e o estado cria o de estoque que falta e, se sobrar só um de controle, o de controle. No ULD: Rede de
 * proteção e Cinta azul (controle), Stretch e Caixa térmica (estoque).
 */
async function seedItems(
  db: SeedDb,
  sectorId: string,
): Promise<{ controls: SeededItem[]; stocks: SeededItem[] }> {
  const base = await db
    .select({ id: item.id, name: item.name, unit: item.unit })
    .from(item)
    .where(eq(item.sectorId, sectorId))
    .orderBy(item.sortOrder, item.id);
  const controls: SeededItem[] = [];
  const stocks: SeededItem[] = [];
  for (const [index, row] of base.entries()) {
    if (index === 1) {
      await db
        .update(item)
        .set({ kind: "stock", unit: DASHBOARD_ITEMS.stockUnit })
        .where(eq(item.id, row.id));
      stocks.push({
        ...row,
        unit: DASHBOARD_ITEMS.stockUnit,
        kind: "stock",
      });
    } else {
      controls.push({ ...row, kind: "control" });
    }
  }
  if (controls.length < 2) {
    const { name, unit } = DASHBOARD_ITEMS.extraControl;
    const created = await insertItem(db, {
      sectorId,
      name,
      unit,
      kind: "control",
    });
    controls.push({ id: created.id, name, unit, kind: "control" });
  }
  const { name, unit } = DASHBOARD_ITEMS.extraStock;
  const created = await insertItem(db, { sectorId, name, unit, kind: "stock" });
  stocks.push({ id: created.id, name, unit, kind: "stock" });
  return { controls, stocks };
}

/** O fim do turno do dia operacional (o que atravessa a meia-noite termina no dia seguinte), em hora de São Paulo. */
function shiftEnd(date: string, turn: Turn): Date {
  const endDate = turn.endsAt < turn.startsAt ? addDays(date, 1) : date;
  return saoPauloAt(
    turn.endsAt.slice(0, 5),
    new Date(`${endDate}T12:00:00-03:00`),
  );
}

async function seedDashboard(db: SeedDb, ctx: StateContext, empty: boolean) {
  const sectorId = await sectorIdByName(db, ctx.sector);
  if (empty) {
    // Turnos criados amanhã: a fonte não gera par nenhum, e o valor é o mesmo sejam quais forem
    // os estados que rodaram antes.
    await db
      .update(shift)
      .set({ createdAt: new Date(ctx.now.getTime() + DAY_MS) })
      .where(eq(shift.sectorId, sectorId));
    return;
  }
  // Turnos criados antes da janela: os pares de todo o período viram entregas.
  await db
    .update(shift)
    .set({ createdAt: new Date("2026-10-01T12:00:00-03:00") })
    .where(and(eq(shift.sectorId, sectorId), eq(shift.active, true)));

  const bruno = await userIdByEmail(db, VISUAL_PEOPLE.bruno.email);
  const carla = await userIdByEmail(db, VISUAL_PEOPLE.carla.email);
  const diego = await userIdByEmail(db, VISUAL_PEOPLE.diego.email);
  const authors = [bruno, carla, diego];
  const turns: Turn[] = await db
    .select({
      id: shift.id,
      name: shift.name,
      startsAt: shift.startsAt,
      endsAt: shift.endsAt,
    })
    .from(shift)
    .where(and(eq(shift.sectorId, sectorId), eq(shift.active, true)))
    .orderBy(shift.sortOrder, shift.id);
  if (turns.length === 0) return;

  // Antes das passagens: o snapshot de cada linha leva o nome, a unidade e o tipo de agora.
  const { controls, stocks } = await seedItems(db, sectorId);

  // Os pares com passagem: só os turnos que já terminaram no instante do estado, do mais antigo ao mais novo.
  const pairs: Pair[] = [];
  for (let day = WINDOW_DAYS - 1; day >= 0; day--) {
    if (OFF_DAYS.has(day)) continue;
    const date = saoPauloDate(ctx.now, -day);
    for (const [index, turn] of turns.entries()) {
      if (SKIPPED_PAIRS.has(`${day}:${index}`)) continue;
      const end = shiftEnd(date, turn);
      if (end.getTime() > ctx.now.getTime()) continue;
      pairs.push({ day, index, turn, date, end });
    }
  }
  pairs.sort((a, b) => a.end.getTime() - b.end.getTime());
  const newest = pairs.at(-1);

  const lines: (typeof handoverItem.$inferInsert)[] = [];
  for (const pair of pairs) {
    const { day, index, turn, date, end } = pair;
    const by = authors[(day + index) % authors.length] ?? bruno;
    const confirmer = by === carla ? diego : carla;
    const awaiting =
      pair === newest || UNCONFIRMED_PAIRS.has(`${day}:${index}`);
    // Entrega 5 min antes do fim do turno e confirmação 10 min depois.
    const deliveredAt = new Date(end.getTime() - 5 * MINUTE_MS);
    const created = await insertHandover(db, {
      sectorId,
      shiftId: turn.id,
      operationalDate: date,
      status: awaiting ? "delivered" : "confirmed",
      deliveredBy: by,
      deliveredAt,
      ...(awaiting
        ? {}
        : {
            confirmedBy: confirmer,
            confirmedAt: new Date(deliveredAt.getTime() + 10 * MINUTE_MS),
          }),
      updatedBy: by,
      shiftNameSnapshot: turn.name,
      occurrencesText: day % 2 ? VISUAL_TEXTS.history.occurrences : "",
      nextShiftText: day % 3 ? VISUAL_TEXTS.history.nextShift : "",
    });
    for (const [k, line] of controls.entries()) {
      lines.push({
        handoverId: created.id,
        itemId: line.id,
        quantity: CONTROL_COUNTS[k]?.[day]?.[index] ?? 0,
        itemNameSnapshot: line.name,
        itemUnitSnapshot: line.unit,
        itemKindSnapshot: line.kind,
      });
    }
    for (const [k, line] of stocks.entries()) {
      const level = STOCK_LEVELS[k]?.[day];
      if (level === undefined) continue;
      lines.push({
        handoverId: created.id,
        itemId: line.id,
        quantity: level + (turns.length - 1 - index),
        itemNameSnapshot: line.name,
        itemUnitSnapshot: line.unit,
        itemKindSnapshot: line.kind,
      });
    }
  }
  if (lines.length > 0) await db.insert(handoverItem).values(lines);
  await db
    .update(handover)
    .set({ createdAt: sql`${handover.deliveredAt}` })
    .where(eq(handover.sectorId, sectorId));

  await insertRequest(db, {
    sectorId,
    createdBy: bruno,
    destinationId: await destinationIdByName(
      db,
      VISUAL_TEXTS.recentRequests.destination,
    ),
    description: VISUAL_TEXTS.recentRequests.descriptionPrefix,
    status: "requested",
    createdAt: new Date(`${saoPauloDate(ctx.now, -1)}T12:00:00-03:00`),
  });
}

const withData: StateSeeder = (db, ctx) => seedDashboard(db, ctx, false);
const empty: StateSeeder = (db, ctx) => seedDashboard(db, ctx, true);

export const DASHBOARD_STATES: Record<string, StateSeeder> = {
  "dados-admin-escuro": withData,
  "dados-admin-claro": withData,
  "dados-colega-escuro": withData,
  "vazio-admin-escuro": empty,
};
