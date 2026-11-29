// Estado visual do Dashboard: pessoas, turnos e números inventados.
import { insertHandover, insertRequest } from "../../../../test/fixtures";
import { VISUAL_PEOPLE, VISUAL_TEXTS } from "../../vocabulary.mjs";
import {
  type SeedDb,
  saoPauloDate,
  sectorIdByName,
  userIdByEmail,
} from "../world";
import type { StateContext, StateSeeder } from "./index";

async function seedDashboard(db: SeedDb, ctx: StateContext, empty: boolean) {
  if (empty) return;
  const sectorId = await sectorIdByName(db, ctx.sector);
  const by = await userIdByEmail(db, VISUAL_PEOPLE.bruno.email);
  const confirmer = await userIdByEmail(db, VISUAL_PEOPLE.ana.email);
  const firstShift = await db.query.shift.findFirst({
    where: (s, { eq: e }) => e(s.sectorId, sectorId),
  });
  if (!firstShift) return;
  for (const day of [0, 1, 2]) {
    await insertHandover(db, {
      sectorId,
      shiftId: firstShift.id,
      operationalDate: saoPauloDate(ctx.now, -day),
      status: "confirmed",
      deliveredBy: by,
      deliveredAt: new Date(`${saoPauloDate(ctx.now, -day)}T18:00:00-03:00`),
      confirmedBy: confirmer,
      confirmedAt: new Date(`${saoPauloDate(ctx.now, -day)}T18:10:00-03:00`),
    });
  }
  await insertRequest(db, {
    sectorId,
    createdBy: by,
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
