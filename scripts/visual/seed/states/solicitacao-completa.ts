// Estados visuais da solicitação completa (handoff #5): um status por estado, para que cada
// cópia do protótipo meça o seu próprio detalhe. Pessoas e textos inventados.
import { insertRequest } from "../../../../test/fixtures";
import { VISUAL_PEOPLE, VISUAL_TEXTS } from "../../vocabulary.mjs";
import {
  type SeedDb,
  saoPauloDate,
  sectorIdByName,
  userIdByEmail,
} from "../world";
import type { StateContext, StateSeeder } from "./index";

async function seedDetail(
  db: SeedDb,
  ctx: StateContext,
  status: "requested" | "in_transit" | "delivered" | "cancelled",
) {
  const sectorId = await sectorIdByName(db, ctx.sector);
  const by = await userIdByEmail(db, VISUAL_PEOPLE.bruno.email);
  await insertRequest(db, {
    sectorId,
    createdBy: by,
    description: `${VISUAL_TEXTS.recentRequests.descriptionPrefix} ${status}`,
    status,
    createdAt: new Date(`${saoPauloDate(ctx.now, -1)}T12:00:00-03:00`),
    ...(status === "delivered"
      ? {
          statusChangedAt: new Date(
            `${saoPauloDate(ctx.now, 0)}T12:00:00-03:00`,
          ),
          statusChangedBy: by,
        }
      : {}),
    ...(status === "cancelled"
      ? {
          cancelReason: VISUAL_TEXTS.cancelReason,
          statusChangedAt: new Date(
            `${saoPauloDate(ctx.now, 0)}T12:00:00-03:00`,
          ),
          statusChangedBy: by,
        }
      : {}),
  });
}

const separacao: StateSeeder = (db, ctx) => seedDetail(db, ctx, "requested");
const parada: StateSeeder = (db, ctx) => seedDetail(db, ctx, "in_transit");
const entregue: StateSeeder = (db, ctx) => seedDetail(db, ctx, "delivered");
const cancelada: StateSeeder = (db, ctx) => seedDetail(db, ctx, "cancelled");

export const SOLICITACAO_COMPLETA_STATES: Record<string, StateSeeder> = {
  separacao,
  parada,
  entregue,
  cancelada,
};
