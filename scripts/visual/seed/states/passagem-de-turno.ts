// Estados visuais do fluxo de passagem de turno (handoff #3, spec §10.1): só pessoas, turnos e textos
// inventados do vocabulário. As datas são relativas a `ctx.now` (o relógio visual, 27/11/2026 18:00 em
// São Paulo). Os estados de resumo e de correção devolvem o id da passagem que o par abre (`{handover}`).
// Em todo estado o Stretch é `stock` em `rolo` (como no `geral:rico`) e as duas solicitações abertas do
// ULD são as mesmas do snapshot da entrega.
import { and, eq } from "drizzle-orm";

import { item, shift } from "@/db/schema/catalog";
import { handover } from "@/db/schema/handovers";
import { request } from "@/db/schema/requests";
import { sector } from "@/db/schema/sectors";

import {
  insertHandover,
  insertHandoverCorrection,
  insertHandoverItem,
  insertRequest,
  insertRequestEvent,
} from "../../../../test/fixtures";
import {
  VISUAL_PEOPLE,
  VISUAL_SHIFTS,
  VISUAL_TEXTS,
} from "../../vocabulary.mjs";
import {
  destinationIdByName,
  type PersonKey,
  type SeedDb,
  saoPauloAt,
  saoPauloDate,
  sectorIdByName,
  userIdByEmail,
} from "../world";
import type { StateContext, StateSeeder } from "./index";
import { suggestedTarget } from "./inicio";

const DAY_MS = 24 * 60 * 60 * 1000;
// O item que vira estoque em rolo (spec §10.1).
const STOCK_ITEM = "Stretch";
// Quantidades na ordem do mundo base (sort_order): Rede de proteção, Stretch, Cinta azul. Um setor com menos itens
// usa só as primeiras (o `--setor` de outro setor continua funcionando).
const DRAFT_QUANTITIES = [3, 12, 1] as const;
const DELIVERED_QUANTITIES = [20, 15, 0] as const;
// A quantidade da Rede antes da correção da Ana (Rede 18 → 20).
const CORRECTED_FROM = "18";
// Índices em VISUAL_SHIFTS: a entrega de 26/11 é do Turno 2; a mais nova de `resumo-nao-confirmada`, do Turno 1.
const DELIVERED_SHIFT = 1;
const NEWER_SHIFT = 0;

function personId(db: SeedDb, key: PersonKey): Promise<string> {
  return userIdByEmail(db, VISUAL_PEOPLE[key].email);
}

/** O instante `hhmm` (São Paulo) do dia visual andado `daysAgo` dias para trás. */
function at(ctx: StateContext, daysAgo: number, hhmm: string): Date {
  return saoPauloAt(hhmm, new Date(ctx.now.getTime() - daysAgo * DAY_MS));
}

async function sectorItems(db: SeedDb, sectorId: string) {
  return db
    .select({ id: item.id, name: item.name })
    .from(item)
    .where(eq(item.sectorId, sectorId))
    .orderBy(item.sortOrder, item.id);
}

async function shiftAt(db: SeedDb, sectorId: string, index: number) {
  const name = VISUAL_SHIFTS[index]?.name;
  if (!name) throw new Error(`o vocabulário não tem o turno nº ${index + 1}`);
  const [row] = await db
    .select({ id: shift.id, name: shift.name })
    .from(shift)
    .where(and(eq(shift.sectorId, sectorId), eq(shift.name, name)));
  if (!row) throw new Error(`o setor não tem o turno ${name}`);
  return row;
}

async function stretchAsStock(db: SeedDb, sectorId: string): Promise<void> {
  await db
    .update(item)
    .set({ kind: "stock", unit: "rolo" })
    .where(and(eq(item.sectorId, sectorId), eq(item.name, STOCK_ITEM)));
}

/**
 * As duas solicitações abertas do ULD (as duas primeiras paradas do vocabulário): a 1ª solicitada desde 22/11 às
 * 21:00 (parada há 4 dias), a 2ª em separação desde 23/11 às 21:00 (há 3). Com `delivered`, a 2ª foi entregue em
 * 27/11 às 08:00 (depois da entrega da passagem: no resumo ela aparece "Agora: Entregue").
 */
async function seedOpenRequests(
  db: SeedDb,
  ctx: StateContext,
  options: { delivered: boolean },
): Promise<void> {
  const sectorId = await sectorIdByName(db, ctx.sector);
  const [first, second] = VISUAL_TEXTS.staleRequests;
  if (!first || !second) {
    throw new Error("o vocabulário não tem as duas solicitações paradas");
  }
  const ana = await personId(db, "ana");
  await insertRequest(db, {
    sectorId,
    createdBy: await personId(db, "bruno"),
    destinationId: await destinationIdByName(db, first.destination),
    description: first.description,
    status: "requested",
    createdAt: at(ctx, 5, "21:00"),
  });
  const moving = await insertRequest(db, {
    sectorId,
    createdBy: await personId(db, "carla"),
    destinationId: await destinationIdByName(db, second.destination),
    description: second.description,
    status: "in_transit",
    createdAt: at(ctx, 6, "12:00"),
    statusChangedAt: at(ctx, 4, "21:00"),
    statusChangedBy: ana,
  });
  if (!options.delivered) return;
  const deliveredAt = at(ctx, 0, "08:00");
  await db
    .update(request)
    .set({ status: "delivered", statusChangedAt: deliveredAt })
    .where(eq(request.id, moving.id));
  await insertRequestEvent(db, {
    requestId: moving.id,
    fromStatus: "in_transit",
    toStatus: "delivered",
    changedBy: ana,
    changedAt: deliveredAt,
  });
}

/**
 * O rascunho do turno sugerido (o Turno 2 às 18:05), salvo às 17:58 pela Ana: Rede 3, Stretch 12, Cinta 1. Com `full`,
 * a observação na Rede e os dois textos preenchidos (`preenchendo-cheio`).
 */
async function seedDraft(
  db: SeedDb,
  ctx: StateContext,
  options: { full: boolean },
): Promise<void> {
  const sectorId = await sectorIdByName(db, ctx.sector);
  await stretchAsStock(db, sectorId);
  const target = await suggestedTarget(db, sectorId, ctx.now);
  const { history } = VISUAL_TEXTS;
  const created = await insertHandover(db, {
    sectorId,
    shiftId: target.shiftId,
    operationalDate: target.operationalDate,
    status: "draft",
    updatedBy: await personId(db, "ana"),
    ...(options.full
      ? {
          occurrencesText: history.occurrences,
          nextShiftText: history.nextShift,
        }
      : {}),
  });
  for (const [index, line] of (await sectorItems(db, sectorId)).entries()) {
    await insertHandoverItem(db, {
      handoverId: created.id,
      itemId: line.id,
      quantity: DRAFT_QUANTITIES[index] ?? 0,
      note: options.full && index === 0 ? history.note : null,
    });
  }
  await db
    .update(handover)
    .set({ updatedAt: at(ctx, 0, "17:58") })
    .where(eq(handover.id, created.id));
  await seedOpenRequests(db, ctx, { delivered: false });
}

/**
 * A entrega de 26/11 do Turno 2: Rede 20 (com a observação), Stretch 15, Cinta 0, os dois textos, entregue às 21:52.
 * Com `confirmedBy`, confirmada às 22:06 com a observação do recebimento; com `corrected`, as duas correções da Ana em
 * 27/11 às 09:10 (Rede 18 → 20 e a ocorrência). Devolve o id da passagem.
 */
async function seedDelivery(
  db: SeedDb,
  ctx: StateContext,
  options: { by: PersonKey; confirmedBy?: PersonKey; corrected?: boolean },
): Promise<string> {
  const sectorId = await sectorIdByName(db, ctx.sector);
  await stretchAsStock(db, sectorId);
  const turn = await shiftAt(db, sectorId, DELIVERED_SHIFT);
  const by = await personId(db, options.by);
  const confirmer = options.confirmedBy
    ? await personId(db, options.confirmedBy)
    : undefined;
  const { history } = VISUAL_TEXTS;
  const created = await insertHandover(db, {
    sectorId,
    shiftId: turn.id,
    operationalDate: saoPauloDate(ctx.now, -1),
    status: confirmer ? "confirmed" : "delivered",
    shiftNameSnapshot: turn.name,
    occurrencesText: history.occurrences,
    nextShiftText: history.nextShift,
    deliveredBy: by,
    deliveredAt: at(ctx, 1, "21:52"),
    updatedBy: by,
    ...(confirmer
      ? {
          confirmedBy: confirmer,
          confirmedAt: at(ctx, 1, "22:06"),
          confirmationNote: history.receiptNote,
        }
      : {}),
  });
  const lines = await sectorItems(db, sectorId);
  for (const [index, line] of lines.entries()) {
    await insertHandoverItem(db, {
      handoverId: created.id,
      itemId: line.id,
      quantity: DELIVERED_QUANTITIES[index] ?? 0,
      note: index === 0 ? history.note : null,
      snapshot: true,
    });
  }
  if (options.corrected) {
    const first = lines[0];
    if (!first) throw new Error("o setor não tem item para a correção");
    const ana = await personId(db, "ana");
    const correctedAt = at(ctx, 0, "09:10");
    await insertHandoverCorrection(db, {
      handoverId: created.id,
      field: "item_quantity",
      itemId: first.id,
      oldValue: CORRECTED_FROM,
      newValue: String(DELIVERED_QUANTITIES[0]),
      reason: history.countReason,
      correctedBy: ana,
      correctedAt,
    });
    await insertHandoverCorrection(db, {
      handoverId: created.id,
      field: "occurrences_text",
      oldValue: history.correctionOld,
      newValue: history.occurrences,
      reason: history.correctionReason,
      correctedBy: ana,
      // Trinta segundos depois: a ordem da lista (correctedAt, id) fica a do protótipo.
      correctedAt: new Date(correctedAt.getTime() + 30_000),
    });
  }
  await seedOpenRequests(db, ctx, { delivered: true });
  return created.id;
}

/** Uma entrega mais nova do mesmo setor (27/11, Turno 1, entregue pela Carla às 13:52): a de 26/11 vira "Não confirmada". */
async function seedNewerDelivery(db: SeedDb, ctx: StateContext): Promise<void> {
  const sectorId = await sectorIdByName(db, ctx.sector);
  const turn = await shiftAt(db, sectorId, NEWER_SHIFT);
  const carla = await personId(db, "carla");
  await insertHandover(db, {
    sectorId,
    shiftId: turn.id,
    operationalDate: saoPauloDate(ctx.now, 0),
    status: "delivered",
    shiftNameSnapshot: turn.name,
    deliveredBy: carla,
    deliveredAt: at(ctx, 0, "13:52"),
    updatedBy: carla,
  });
}

/** O "Último salvamento às 17:58 por Ana Teste" que o protótipo do Corrigir mostra no rail. */
async function withLastSave(
  db: SeedDb,
  ctx: StateContext,
  handoverId: string,
): Promise<string> {
  await db
    .update(handover)
    .set({
      updatedAt: at(ctx, 0, "17:58"),
      updatedBy: await personId(db, "ana"),
    })
    .where(eq(handover.id, handoverId));
  return handoverId;
}

export const PASSAGEM_DE_TURNO_STATES: Record<string, StateSeeder> = {
  preenchendo: (db, ctx) => seedDraft(db, ctx, { full: false }),
  "preenchendo-cheio": (db, ctx) => seedDraft(db, ctx, { full: true }),
  // Os itens do setor desligados; o rascunho continua salvo ("Último salvamento às 17:58").
  "sem-itens": async (db, ctx) => {
    await seedDraft(db, ctx, { full: false });
    const sectorId = await sectorIdByName(db, ctx.sector);
    await db
      .update(item)
      .set({ active: false })
      .where(eq(item.sectorId, sectorId));
  },
  // Os turnos do setor desligados (sem rascunho: não há turno para sugerir).
  "sem-turnos": async (db, ctx) => {
    const sectorId = await sectorIdByName(db, ctx.sector);
    await seedOpenRequests(db, ctx, { delivered: false });
    await db
      .update(shift)
      .set({ active: false })
      .where(eq(shift.sectorId, sectorId));
  },
  "resumo-aguardando": async (db, ctx) => ({
    handover: await seedDelivery(db, ctx, { by: "bruno" }),
  }),
  "resumo-voce-entregou": async (db, ctx) => ({
    handover: await seedDelivery(db, ctx, { by: "diego" }),
  }),
  "resumo-confirmada": async (db, ctx) => ({
    handover: await seedDelivery(db, ctx, {
      by: "bruno",
      confirmedBy: "carla",
    }),
  }),
  "resumo-corrigida": async (db, ctx) => ({
    handover: await seedDelivery(db, ctx, {
      by: "bruno",
      confirmedBy: "carla",
      corrected: true,
    }),
  }),
  "resumo-inativo": async (db, ctx) => {
    const id = await seedDelivery(db, ctx, { by: "bruno" });
    const sectorId = await sectorIdByName(db, ctx.sector);
    await db
      .update(sector)
      .set({ active: false })
      .where(eq(sector.id, sectorId));
    return { handover: id };
  },
  "resumo-nao-confirmada": async (db, ctx) => {
    const id = await seedDelivery(db, ctx, { by: "bruno" });
    await seedNewerDelivery(db, ctx);
    return { handover: id };
  },
  // A entrega aguardando (o admin corrige direto) e a confirmada (o admin corrige com motivo), abertas pela Ana.
  corrigir: async (db, ctx) => ({
    handover: await withLastSave(
      db,
      ctx,
      await seedDelivery(db, ctx, { by: "bruno" }),
    ),
  }),
  "corrigir-motivo": async (db, ctx) => ({
    handover: await withLastSave(
      db,
      ctx,
      await seedDelivery(db, ctx, { by: "bruno", confirmedBy: "carla" }),
    ),
  }),
};
