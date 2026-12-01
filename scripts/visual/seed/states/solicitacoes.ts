// Estados visuais de Solicitações (handoff #4): só pessoas, destinos e textos inventados.
import { insertRequest, insertRequestItem } from "../../../../test/fixtures";
import {
  VISUAL_DESTINATIONS,
  VISUAL_PEOPLE,
  VISUAL_TEXTS,
} from "../../vocabulary.mjs";
import {
  destinationIdByName,
  type SeedDb,
  saoPauloDate,
  sectorIdByName,
  userIdByEmail,
} from "../world";
import type { StateContext, StateSeeder } from "./index";

const STATUS = ["requested", "in_transit", "delivered"] as const;

async function seedRequests(db: SeedDb, ctx: StateContext, count: number) {
  const sectorId = await sectorIdByName(db, ctx.sector);
  const by = await userIdByEmail(db, VISUAL_PEOPLE.bruno.email);
  for (const [index, status] of STATUS.entries()) {
    if (index >= count) break;
    const destinationId = await destinationIdByName(
      db,
      VISUAL_DESTINATIONS[index % VISUAL_DESTINATIONS.length],
    );
    const { id } = await insertRequest(db, {
      sectorId,
      createdBy: by,
      destinationId,
      description: `${VISUAL_TEXTS.recentRequests.descriptionPrefix} ${index + 1}`,
      status,
      createdAt: new Date(
        `${saoPauloDate(ctx.now, -(index + 1))}T12:00:00-03:00`,
      ),
    });
    await insertRequestItem(db, {
      requestId: id,
      itemId:
        (
          await db.query.item.findFirst({
            where: (i, { eq: e }) => e(i.sectorId, sectorId),
            orderBy: (i, { asc }) => [asc(i.sortOrder), asc(i.id)],
          })
        )?.id ?? "",
      quantity: index + 2,
    });
  }
}

const many: StateSeeder = (db, ctx) => seedRequests(db, ctx, 3);
const few: StateSeeder = (db, ctx) => seedRequests(db, ctx, 1);
const empty: StateSeeder = async () => {};

export const SOLICITACOES_STATES: Record<string, StateSeeder> = {
  "quadro-varias": many,
  "quadro-poucas": few,
  "quadro-vazio": empty,
};
