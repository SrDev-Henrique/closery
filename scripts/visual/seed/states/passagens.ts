// Estado visual de Passagens. "Várias" semeia os 30 dias do protótipo nos quatro setores com o gerador
// dele (o `rows()` do `<script>` da cópia), portado abaixo: a mesma semente dá a mesma linha nos dois
// lados. "Poucas" (1 de hoje e 3 de ontem) e "vazio" ficam como estavam. Datas relativas a `ctx.now`.

import { and, eq } from "drizzle-orm";

import { item, shift } from "@/db/schema/catalog";
import { handover, handoverCorrection } from "@/db/schema/handovers";
import { insertHandover, insertHandoverItem } from "../../../../test/fixtures";
import {
  VISUAL_PEOPLE,
  VISUAL_SECTORS,
  VISUAL_TEXTS,
} from "../../vocabulary.mjs";
import {
  type PersonKey,
  type SeedDb,
  saoPauloAt,
  saoPauloDate,
  sectorIdByName,
  userIdByEmail,
} from "../world";
import type { StateContext, StateSeeder } from "./index";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Os dias que o protótipo gera (o período de 30 dias; o padrão de 7 e o Intervalo são prefixos). */
export const PROTO_DAYS = 30;

// As seis pessoas do protótipo (duas repetidas, com avatar diferente lá): o índice faz parte do sorteio.
const PROTO_PEOPLE: readonly PersonKey[] = [
  "ana",
  "bruno",
  "carla",
  "diego",
  "ana",
  "bruno",
];
// O começo do horário de entrega de cada turno (o protótipo soma um dígito sorteado: "13:4" + 7).
const PROTO_DELIVERY_PREFIX = ["13:4", "21:5", "05:5"] as const;

const rnd = (n: number) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

const personAt = (index: number): PersonKey => PROTO_PEOPLE[index] ?? "ana";

export type ProtoSituation =
  | "missing"
  | "awaiting"
  | "unconfirmed"
  | "confirmed";

export type ProtoRow = {
  day: number;
  /** 0 = Turno 1, 1 = Turno 2, 2 = Turno 3 (a ordem do vocabulário). */
  shiftIndex: number;
  /** O índice do setor em VISUAL_SECTORS (ULD 0, Carga 1, Operações 2, Rampa 3), não o da ordem de exibição. */
  sectorIndex: number;
  situation: ProtoSituation;
  draft: boolean;
  corrected: boolean;
  deliverer: PersonKey;
  confirmer: PersonKey;
  /** Se a passagem tem linha de cada um dos três primeiros itens do setor. */
  items: readonly boolean[];
  /** "HH:MM" da entrega (no dia do turno; o turno 3 entrega na manhã seguinte). */
  time: string;
};

/**
 * As linhas do protótipo para `days` dias e os setores `sectorIndexes`, na ordem em que ele as gera
 * (dia, turno 3 ao 1, setor). Dois desvios do original, ambos do banco: quem entregou nunca confirma
 * (`handover_confirmer_ne_deliverer`), então o confirmador é o próximo da lista de nome diferente.
 */
export function protoRows(
  days: number,
  sectorIndexes: readonly number[],
): ProtoRow[] {
  const out: ProtoRow[] = [];
  for (let day = 0; day < days; day++) {
    for (let shiftIndex = 2; shiftIndex >= 0; shiftIndex--) {
      for (const sectorIndex of sectorIndexes) {
        if (day === 0 && shiftIndex > 0) continue;
        const seed = day * 31 + shiftIndex * 7 + sectorIndex * 101;
        const r = rnd(seed);
        let situation: ProtoSituation;
        let draft = false;
        let corrected = false;
        if (day === 0) {
          situation = "missing";
          draft = true;
        } else if (day === 1 && shiftIndex === 2) {
          situation = "awaiting";
        } else if (r < 0.08) {
          situation = "missing";
        } else if (r < 0.16) {
          situation = "unconfirmed";
        } else {
          situation = "confirmed";
          corrected = r < 0.26;
        }
        const delivererIndex = Math.floor(rnd(seed + 3) * 6);
        let confirmerIndex = Math.floor(rnd(seed + 5) * 6);
        if (confirmerIndex === delivererIndex) {
          confirmerIndex = (delivererIndex + 1) % 6;
        }
        while (personAt(confirmerIndex) === personAt(delivererIndex)) {
          confirmerIndex = (confirmerIndex + 1) % 6;
        }
        out.push({
          day,
          shiftIndex,
          sectorIndex,
          situation,
          draft,
          corrected,
          deliverer: personAt(delivererIndex),
          confirmer: personAt(confirmerIndex),
          items: [0, 1, 2].map((i) => rnd(seed + 11 + i) > 0.35),
          time: `${PROTO_DELIVERY_PREFIX[shiftIndex]}${Math.floor(rnd(seed + 9) * 10)}`,
        });
      }
    }
  }
  return out;
}

async function seedMany(db: SeedDb, ctx: StateContext): Promise<void> {
  // A fonte gera "Sem passagem" a partir do dia em que o turno foi criado: os 30 dias do protótipo.
  const windowStart = saoPauloDate(ctx.now, -(PROTO_DAYS - 1));
  await db
    .update(shift)
    .set({ createdAt: new Date(`${windowStart}T12:00:00-03:00`) });

  const users = {
    ana: await userIdByEmail(db, VISUAL_PEOPLE.ana.email),
    bruno: await userIdByEmail(db, VISUAL_PEOPLE.bruno.email),
    carla: await userIdByEmail(db, VISUAL_PEOPLE.carla.email),
    diego: await userIdByEmail(db, VISUAL_PEOPLE.diego.email),
  } satisfies Record<PersonKey, string>;

  for (const [sectorIndex, { name }] of VISUAL_SECTORS.entries()) {
    const sectorId = await sectorIdByName(db, name);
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
    const items = await db
      .select({ id: item.id })
      .from(item)
      .where(eq(item.sectorId, sectorId))
      .orderBy(item.sortOrder);

    for (const row of protoRows(PROTO_DAYS, [sectorIndex])) {
      const turn = turns[row.shiftIndex];
      if (!turn)
        throw new Error(`setor ${name}: falta o turno ${row.shiftIndex + 1}`);
      const operationalDate = saoPauloDate(ctx.now, -row.day);

      if (row.draft) {
        const created = await insertHandover(db, {
          sectorId,
          shiftId: turn.id,
          operationalDate,
          status: "draft",
          updatedBy: users[row.deliverer],
          shiftNameSnapshot: turn.name,
        });
        await db
          .update(handover)
          .set({ updatedAt: saoPauloAt("07:58", ctx.now) })
          .where(eq(handover.id, created.id));
        continue;
      }
      // "Sem passagem": nenhuma linha no banco; a fonte gera o par encerrado sozinha.
      if (row.situation === "missing") continue;

      // O turno que atravessa a meia-noite entrega na manhã do dia seguinte.
      const overnight = turn.endsAt < turn.startsAt;
      const deliveredAt = saoPauloAt(
        row.time,
        new Date(
          ctx.now.getTime() - (overnight ? row.day - 1 : row.day) * DAY_MS,
        ),
      );
      const confirmed = row.situation === "confirmed";
      const created = await insertHandover(db, {
        sectorId,
        shiftId: turn.id,
        operationalDate,
        status: confirmed ? "confirmed" : "delivered",
        deliveredBy: users[row.deliverer],
        deliveredAt,
        confirmedBy: confirmed ? users[row.confirmer] : undefined,
        confirmedAt: confirmed
          ? new Date(deliveredAt.getTime() + 10 * 60 * 1000)
          : undefined,
        updatedBy: users[row.deliverer],
        shiftNameSnapshot: turn.name,
      });
      if (row.corrected) {
        await db.insert(handoverCorrection).values({
          handoverId: created.id,
          field: "occurrences_text",
          oldValue: VISUAL_TEXTS.history.correctionOld,
          newValue: VISUAL_TEXTS.history.occurrences,
          reason: VISUAL_TEXTS.history.correctionReason,
          correctedBy: users.ana,
          correctedAt: new Date(deliveredAt.getTime() + 20 * 60 * 1000),
        });
      }
      for (const [index, line] of items.entries()) {
        if (!row.items[index]) continue;
        await insertHandoverItem(db, {
          handoverId: created.id,
          itemId: line.id,
          quantity: (row.day + index * 3) % 9,
          note: null,
          snapshot: true,
        });
      }
    }
  }
}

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

// "Várias" é o protótipo de 30 dias nos quatro setores (o período padrão de 7 dias e o Intervalo são
// os primeiros dias do mesmo banco). O ramo "many" do `seedRows` acima não é mais chamado.
const many: StateSeeder = (db, ctx) => seedMany(db, ctx);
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
