// Estado visual da solicitação completa (handoff #5): pessoas e textos inventados.
import { insertRequest } from "../../../../test/fixtures";
import { VISUAL_PEOPLE, VISUAL_TEXTS } from "../../vocabulary.mjs";
import {
  type SeedDb,
  saoPauloDate,
  sectorIdByName,
  userIdByEmail,
} from "../world";
import type { StateContext, StateSeeder } from "./index";

async function detail(db: SeedDb, ctx: StateContext) {
  const sectorId = await sectorIdByName(db, ctx.sector);
  const by = await userIdByEmail(db, VISUAL_PEOPLE.bruno.email);
  await insertRequest(db, {
    sectorId,
    createdBy: by,
    description: `${VISUAL_TEXTS.recentRequests.descriptionPrefix} detalhe`,
    status: "requested",
    createdAt: new Date(`${saoPauloDate(ctx.now, -1)}T12:00:00-03:00`),
  });
}

export const SOLICITACAO_COMPLETA_STATES: Record<string, StateSeeder> = {
  detail,
};
