// Estados visuais da solicitação completa (handoff #5): um status por estado, para que cada
// cópia do protótipo meça o seu próprio detalhe. Pessoas e textos inventados; a solicitação leva
// destino da lista, itens e comentários, como o detalhe mostra.
import { eq } from "drizzle-orm";

import { item } from "@/db/schema/catalog";

import {
  insertRequest,
  insertRequestComment,
  insertRequestItem,
} from "../../../../test/fixtures";
import { VISUAL_PEOPLE, VISUAL_TEXTS } from "../../vocabulary.mjs";
import {
  destinationIdByName,
  type SeedDb,
  sectorIdByName,
  userIdByEmail,
} from "../world";
import type { StateContext, StateSeeder } from "./index";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const ITEM_QUANTITIES = [4, 2] as const;

type DetailState = "separacao" | "parada" | "entregue" | "cancelada";

// Quando cada estado foi criado e mudou de status, antes de `ctx.now`. "Parada" é aberta e há mais
// de 72 h no mesmo status (src/features/requests/stale.ts); "separação" mudou há poucas horas.
const TIMING: Record<
  DetailState,
  {
    status: "requested" | "in_transit" | "delivered" | "cancelled";
    createdAgo: number;
    changedAgo: number;
  }
> = {
  separacao: {
    status: "in_transit",
    createdAgo: DAY_MS,
    changedAgo: 5 * HOUR_MS,
  },
  parada: {
    status: "requested",
    createdAgo: 4 * DAY_MS,
    changedAgo: 4 * DAY_MS,
  },
  entregue: {
    status: "delivered",
    createdAgo: DAY_MS,
    changedAgo: 3 * HOUR_MS,
  },
  cancelada: {
    status: "cancelled",
    createdAgo: DAY_MS,
    changedAgo: 3 * HOUR_MS,
  },
};

async function seedDetail(
  db: SeedDb,
  ctx: StateContext,
  name: DetailState,
): Promise<void> {
  const { status, createdAgo, changedAgo } = TIMING[name];
  const sectorId = await sectorIdByName(db, ctx.sector);
  const bruno = await userIdByEmail(db, VISUAL_PEOPLE.bruno.email);
  const ana = await userIdByEmail(db, VISUAL_PEOPLE.ana.email);
  const now = ctx.now.getTime();
  const createdAt = new Date(now - createdAgo);
  const created = await insertRequest(db, {
    sectorId,
    createdBy: bruno,
    destinationId: await destinationIdByName(
      db,
      VISUAL_TEXTS.recentRequests.destination,
    ),
    description: VISUAL_TEXTS.completeRequest.description,
    status,
    createdAt,
    statusChangedAt: new Date(now - changedAgo),
    statusChangedBy: ana,
    ...(status === "cancelled"
      ? { cancelReason: VISUAL_TEXTS.cancelReason }
      : {}),
  });

  const items = await db
    .select({ id: item.id })
    .from(item)
    .where(eq(item.sectorId, sectorId))
    .orderBy(item.sortOrder, item.id);
  for (const [index, quantity] of ITEM_QUANTITIES.entries()) {
    const line = items[index];
    if (!line) throw new Error("o setor não tem itens para a solicitação");
    await insertRequestItem(db, {
      requestId: created.id,
      itemId: line.id,
      quantity,
    });
  }
  // Comentários depois da criação, em ordem; o motivo do cancelamento já vem do fixture.
  for (const [index, body] of VISUAL_TEXTS.completeRequest.comments.entries()) {
    await insertRequestComment(db, {
      requestId: created.id,
      authorId: index % 2 === 0 ? ana : bruno,
      body,
      createdAt: new Date(createdAt.getTime() + (index + 1) * HOUR_MS),
    });
  }
}

const separacao: StateSeeder = (db, ctx) => seedDetail(db, ctx, "separacao");
const parada: StateSeeder = (db, ctx) => seedDetail(db, ctx, "parada");
const entregue: StateSeeder = (db, ctx) => seedDetail(db, ctx, "entregue");
const cancelada: StateSeeder = (db, ctx) => seedDetail(db, ctx, "cancelada");

export const SOLICITACAO_COMPLETA_STATES: Record<string, StateSeeder> = {
  separacao,
  parada,
  entregue,
  cancelada,
};
