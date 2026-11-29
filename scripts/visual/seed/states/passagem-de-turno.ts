// Estados visuais do fluxo de passagem de turno (handoff #3): só pessoas, turnos e textos
// inventados. As datas são relativas a `ctx.now`, como nos demais estados do seed.
import { and, eq } from "drizzle-orm";

import { shift } from "@/db/schema/catalog";

import { insertHandover } from "../../../../test/fixtures";
import { saoPauloDate, sectorIdByName } from "../world";
import type { StateContext, StateSeeder } from "./index";
import { suggestedTarget } from "./inicio";

/**
 * Preenchendo: o rascunho do turno sugerido, com ocorrência já salva e uma
 * observação de item, para que as três seções do formulário tenham conteúdo.
 */
const draft: StateSeeder = async (db, ctx: StateContext) => {
  const sectorId = await sectorIdByName(db, ctx.sector);
  // Turnos criados bem antes de hoje: todos os pares do dia aparecem no resumo.
  await db
    .update(shift)
    .set({ createdAt: new Date("2026-10-01T12:00:00-03:00") })
    .where(and(eq(shift.sectorId, sectorId), eq(shift.active, true)));
  const target = await suggestedTarget(db, sectorId, ctx.now);
  await db
    .update(shift)
    .set({ active: false })
    .where(
      and(eq(shift.sectorId, sectorId), eq(shift.id, target.others[0] ?? "")),
    );
  await db
    .update(shift)
    .set({ active: false })
    .where(
      and(eq(shift.sectorId, sectorId), eq(shift.id, target.others[1] ?? "")),
    );

  await insertHandover(db, {
    sectorId,
    shiftId: target.shiftId,
    operationalDate: saoPauloDate(ctx.now, 0),
    status: "draft",
  });
};

export const PASSAGEM_DE_TURNO_STATES: Record<string, StateSeeder> = {
  preenchendo: draft,
};
