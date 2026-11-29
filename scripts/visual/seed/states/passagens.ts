// Estado visual de Passagens: as 19 linhas do protótipo (6 dias × 3 turnos + 1), com uma pendente
// salva por uma pessoa fictícia. Datas relativas a `ctx.now`, como os demais estados do seed.

import { and, eq } from "drizzle-orm";

import { item, shift } from "@/db/schema/catalog";
import { handover, handoverCorrection } from "@/db/schema/handovers";
import { insertHandover, insertHandoverItem } from "../../../../test/fixtures";
import { VISUAL_PEOPLE, VISUAL_TEXTS } from "../../vocabulary.mjs";
import {
  type SeedDb,
  saoPauloAt,
  saoPauloDate,
  sectorIdByName,
  userIdByEmail,
} from "../world";
import type { StateContext, StateSeeder } from "./index";

const DAY_MS = 24 * 60 * 60 * 1000;

async function seedRows(
  db: SeedDb,
  ctx: StateContext,
  variant: "many" | "few" | "empty",
): Promise<void> {
  const sectorId = await sectorIdByName(db, ctx.sector);
  if (variant === "empty") {
    await db
      .update(shift)
      .set({ createdAt: new Date(ctx.now.getTime() + DAY_MS) })
      .where(eq(shift.sectorId, sectorId));
    return;
  }
  // O período padrão é hoje-6..hoje. Limitar o `created_at` dos turnos limita
  // os pares que a fonte gera: 7+6+6 = 19 linhas no estado cheio, 2×3 = 6 no curto.
  const turns = await db
    .select({
      id: shift.id,
      name: shift.name,
      startsAt: shift.startsAt,
      endsAt: shift.endsAt,
    })
    .from(shift)
    .where(eq(shift.sectorId, sectorId))
    .orderBy(shift.sortOrder);
  for (const [index, turn] of turns.entries()) {
    const created =
      variant === "few"
        ? saoPauloDate(ctx.now, -1)
        : index > 0
          ? saoPauloDate(ctx.now, -6)
          : "2026-10-01";
    await db
      .update(shift)
      .set({ createdAt: new Date(`${created}T12:00:00-03:00`) })
      .where(eq(shift.id, turn.id));
  }
  const people = [
    VISUAL_PEOPLE.bruno,
    VISUAL_PEOPLE.diego,
    // Terceira pessoa do vocabulário inventado (a do rascunho/meia-noite).
    Object.values(VISUAL_PEOPLE)[2],
  ];
  const authors = await Promise.all(
    people.map((person) => userIdByEmail(db, person.email)),
  );
  const confirmer = await userIdByEmail(db, VISUAL_PEOPLE.ana.email);
  // No estado "poucas" o protótipo desenha quem entregou em ordem própria e um
  // dos turnos com correção, com o da meia-noite ainda aguardando.
  const fewAuthors = [authors[1], authors[0], authors[2]];
  const items = await db
    .select({ id: item.id })
    .from(item)
    .where(eq(item.sectorId, sectorId))
    .orderBy(item.sortOrder);

  const days = variant === "few" ? 2 : 7;
  for (let day = 0; day < days; day++) {
    const date = saoPauloDate(ctx.now, -day);
    const dayNow = new Date(ctx.now.getTime() - day * DAY_MS);
    for (const [index, turn] of turns.entries()) {
      // O protótipo não desenha os turnos 2 e 3 de hoje: 7+3×6 = 19 linhas no
      // estado cheio e 1+3 = 4 no curto.
      if (day === 0 && index > 0) continue;
      // Uma linha de rascunho: sem passagem, mas com quem salvou e quando.
      if (
        day === 0 &&
        index === 0 &&
        (variant === "many" || variant === "few")
      ) {
        await insertHandover(db, {
          sectorId,
          shiftId: turn.id,
          operationalDate: date,
          status: "draft",
          updatedBy: variant === "few" ? authors[2] : authors[0],
          shiftNameSnapshot: turn.name,
        });
        continue;
      }
      let [endHour = 0, endMinute = 0] = turn.endsAt.split(":").map(Number);
      endMinute -= 5;
      if (endMinute < 0) {
        endMinute += 60;
        endHour = (endHour + 23) % 24;
      }
      const endDay =
        turn.endsAt < turn.startsAt
          ? new Date(dayNow.getTime() + DAY_MS)
          : dayNow;
      const deliveredAt = saoPauloAt(
        `${String(endHour).padStart(2, "0")}:${String(endMinute).padStart(2, "0")}`,
        endDay,
      );
      const few = variant === "few";
      const by =
        (few ? fewAuthors[index] : authors[index % authors.length]) ??
        authors[0];
      const fewTimes = ["13:47", "21:50", "05:50"];
      const delivered = few
        ? saoPauloAt(fewTimes[index] ?? fewTimes[0], endDay)
        : deliveredAt;
      // O turno da meia-noite de ontem está entregue, mas ainda sem confirmação.
      const awaiting = few && day === 1 && index === 2;
      const created = await insertHandover(db, {
        sectorId,
        shiftId: turn.id,
        operationalDate: date,
        status: awaiting ? "delivered" : "confirmed",
        deliveredBy: by,
        deliveredAt: delivered,
        confirmedBy: awaiting ? undefined : confirmer,
        confirmedAt: awaiting
          ? undefined
          : new Date(delivered.getTime() + 10 * 60 * 1000),
        updatedBy: by,
        shiftNameSnapshot: turn.name,
      });
      if (few && day === 1 && index === 1) {
        await db.insert(handoverCorrection).values({
          handoverId: created.id,
          field: "next_shift_text",
          oldValue: "",
          newValue: VISUAL_TEXTS.history.nextShift,
          reason: VISUAL_TEXTS.history.occurrences,
          correctedBy: confirmer,
          correctedAt: new Date(delivered.getTime() + 20 * 60 * 1000),
        });
      }
      for (const [itemIndex, line] of items.entries()) {
        await insertHandoverItem(db, {
          handoverId: created.id,
          itemId: line.id,
          quantity: (day + itemIndex * 3) % 9,
          note: null,
          snapshot: true,
        });
      }
    }
  }

  if (variant === "few") {
    // Sem os pares de hoje para os turnos 2 e 3 (o protótipo só desenha o Turno 1
    // em "Hoje"), mantendo as passagens de ontem visíveis pela primeira seleção.
    for (const turn of turns.slice(1)) {
      await db
        .update(shift)
        .set({ active: false })
        .where(eq(shift.id, turn.id));
    }
    await db
      .update(handover)
      .set({ updatedAt: saoPauloAt("07:58", ctx.now) })
      .where(
        and(
          eq(handover.sectorId, sectorId),
          eq(handover.operationalDate, saoPauloDate(ctx.now, 0)),
          eq(handover.status, "draft"),
        ),
      );
  }
}

const many: StateSeeder = (db, ctx) => seedRows(db, ctx, "many");
const few: StateSeeder = (db, ctx) => seedRows(db, ctx, "few");
const empty: StateSeeder = (db, ctx) => seedRows(db, ctx, "empty");

export const PASSAGENS_STATES: Record<string, StateSeeder> = {
  "varias-admin-escuro": many,
  "varias-admin-claro": many,
  "varias-operador-escuro": many,
  "varias-operador-claro": many,
  "poucas-admin-escuro": few,
  "poucas-admin-claro": few,
  "poucas-operador-escuro": few,
  "poucas-operador-claro": few,
  "vazio-admin-escuro": empty,
  "vazio-admin-claro": empty,
  "vazio-operador-escuro": empty,
  "vazio-operador-claro": empty,
  "paginas-admin-escuro": many,
  "filtros-admin-escuro": many,
};
