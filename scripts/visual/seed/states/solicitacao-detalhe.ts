// Estados visuais do detalhe da solicitação (handoff #5, a página, e #4 §8, o preview): uma solicitação por estado, a do
// vocabulário (`DETAIL_REQUESTS`), com itens, linha do tempo, comentários e a passagem de origem; `inativo` é a de
// separação com o setor ULD desligado. Pessoas e textos inventados. Cada estado devolve o id da solicitação que o par abre
// (o `request` do `state.json`, o `{request}` de `/solicitacoes/{request}`).
//
// Os instantes do vocabulário são absolutos (a página mostra "25/11/2026 às 09:56"). Só o `status_changed_at` é relativo
// ao `ctx.now`: 12:00 de São Paulo, `daysInStatus` dias antes de hoje. Com o relógio visual às 18:00, os "N dias neste
// status" (floor de 24 h) e a parada (mais de 72 h) dão o `dis` e o `dis >= 3` do protótipo mesmo com o relógio correndo
// até 17 h 59 min (o `solicitacoes:varias` faz o mesmo). Por isso ele não é o horário do último evento da linha do tempo.
import { and, eq } from "drizzle-orm";

import { item, shift } from "@/db/schema/catalog";
import { sector } from "@/db/schema/sectors";
import type { RequestStatus } from "@/lib/requestStatuses";

import {
  insertHandover,
  insertRequest,
  insertRequestComment,
  insertRequestEvent,
  insertRequestItem,
} from "../../../../test/fixtures";
import { DETAIL_REQUESTS, VISUAL_PEOPLE } from "../../vocabulary.mjs";
import {
  destinationIdByName,
  type PersonKey,
  type SeedDb,
  saoPauloDate,
  sectorIdByName,
  userIdByEmail,
} from "../world";
import type { StateContext, StateSeeder } from "./index";

const MINUTE_MS = 60 * 1000;
const STATUS_CLOCK = "12:00";
// A passagem de origem: entregue 30 min depois da criação da solicitação e confirmada 1 h depois.
const ORIGIN_DELIVERED_AFTER_MS = 30 * MINUTE_MS;
const ORIGIN_CONFIRMED_AFTER_MS = 60 * MINUTE_MS;

type DetailKey = keyof typeof DETAIL_REQUESTS;
type DetailSpec = (typeof DETAIL_REQUESTS)[DetailKey];

/** "2026-11-25 09:56" (hora de São Paulo, UTC−3 o ano todo desde 2019) como instante. Lança se a data não existe. */
export function detailInstant(stamp: string): Date {
  const instant = new Date(`${stamp.replace(" ", "T")}:00-03:00`);
  if (Number.isNaN(instant.getTime())) {
    throw new Error(`data inválida no vocabulário: "${stamp}"`);
  }
  return instant;
}

async function peopleIds(db: SeedDb): Promise<Record<PersonKey, string>> {
  const users = {} as Record<PersonKey, string>;
  for (const key of Object.keys(VISUAL_PEOPLE) as PersonKey[]) {
    users[key] = await userIdByEmail(db, VISUAL_PEOPLE[key].email);
  }
  return users;
}

/** Os itens do setor, na ordem do vocabulário; a unidade do cadastro vira a da linha só durante a gravação do snapshot. */
async function addItems(
  db: SeedDb,
  requestId: string,
  sectorId: string,
  lines: DetailSpec["items"],
): Promise<void> {
  const catalog = await db
    .select({ id: item.id, name: item.name, unit: item.unit })
    .from(item)
    .where(eq(item.sectorId, sectorId));
  for (const line of lines) {
    const found = catalog.find((row) => row.name === line.name);
    if (!found) throw new Error(`o setor não tem o item ${line.name}`);
    const swap = found.unit !== line.unit;
    if (swap) {
      await db
        .update(item)
        .set({ unit: line.unit })
        .where(eq(item.id, found.id));
    }
    await insertRequestItem(db, {
      requestId,
      itemId: found.id,
      quantity: line.quantity,
    });
    if (swap) {
      await db
        .update(item)
        .set({ unit: found.unit })
        .where(eq(item.id, found.id));
    }
  }
}

async function seedOrigin(
  db: SeedDb,
  spec: DetailSpec,
  sectorId: string,
  users: Record<PersonKey, string>,
  createdAt: Date,
): Promise<string | undefined> {
  if (spec.origin === null) return undefined;
  const [turn] = await db
    .select({ id: shift.id })
    .from(shift)
    .where(
      and(eq(shift.sectorId, sectorId), eq(shift.name, spec.origin.shift)),
    );
  if (!turn) {
    throw new Error(`o setor ${spec.sector} não tem o ${spec.origin.shift}`);
  }
  const deliveredAt = new Date(createdAt.getTime() + ORIGIN_DELIVERED_AFTER_MS);
  const created = await insertHandover(db, {
    sectorId,
    shiftId: turn.id,
    operationalDate: spec.origin.date,
    status: "confirmed",
    deliveredBy: users[spec.createdBy],
    deliveredAt,
    confirmedBy: users.ana,
    confirmedAt: new Date(deliveredAt.getTime() + ORIGIN_CONFIRMED_AFTER_MS),
    shiftNameSnapshot: spec.origin.shift,
  });
  return created.id;
}

async function seedDetail(
  db: SeedDb,
  ctx: StateContext,
  key: DetailKey,
): Promise<{ request: string }> {
  const spec = DETAIL_REQUESTS[key];
  const users = await peopleIds(db);
  const sectorId = await sectorIdByName(db, spec.sector);
  const createdAt = detailInstant(spec.createdAt);
  const noon = detailInstant(
    `${saoPauloDate(ctx.now, -spec.daysInStatus)} ${STATUS_CLOCK}`,
  );
  const statusChangedAt =
    noon.getTime() < createdAt.getTime() ? createdAt : noon;

  const instants = [
    createdAt,
    statusChangedAt,
    ...spec.events.map((event) => detailInstant(event.at)),
    ...spec.comments.map((comment) => detailInstant(comment.at)),
  ];
  const latest = Math.max(...instants.map((instant) => instant.getTime()));
  if (latest > ctx.now.getTime() - MINUTE_MS) {
    throw new Error(
      `o relógio do estado (${ctx.now.toISOString()}) é anterior a ${new Date(latest).toISOString()}: a solicitação não nasce no futuro (use o relógio visual, 27/11/2026 18:00)`,
    );
  }

  let destinationInput:
    | { destinationId: string }
    | { destinationOther: string };
  if (spec.destination !== null) {
    destinationInput = {
      destinationId: await destinationIdByName(db, spec.destination),
    };
  } else if (spec.destinationOther !== null) {
    destinationInput = { destinationOther: spec.destinationOther };
  } else {
    throw new Error("a solicitação precisa de um destino");
  }

  const originHandoverId = await seedOrigin(
    db,
    spec,
    sectorId,
    users,
    createdAt,
  );
  // Sem `events` da fixture: ela exige `status_changed_at = created_at` para "requested"; a linha do tempo vai à mão.
  const created = await insertRequest(db, {
    sectorId,
    createdBy: users[spec.createdBy],
    ...destinationInput,
    description: spec.description,
    status: spec.status,
    createdAt,
    statusChangedAt,
    ...(originHandoverId === undefined ? {} : { originHandoverId }),
    events: false,
  });

  await insertRequestEvent(db, {
    requestId: created.id,
    fromStatus: null,
    toStatus: "requested",
    changedBy: users[spec.createdBy],
    changedAt: createdAt,
  });
  let previous: RequestStatus = "requested";
  for (const event of spec.events) {
    const at = detailInstant(event.at);
    const moved = await insertRequestEvent(db, {
      requestId: created.id,
      fromStatus: previous,
      toStatus: event.to,
      changedBy: users[event.by],
      changedAt: at,
    });
    previous = event.to;
    // O motivo do cancelamento é um comentário ligado ao evento (nunca se apaga).
    if (event.reason !== undefined) {
      await insertRequestComment(db, {
        requestId: created.id,
        authorId: users[event.by],
        body: event.reason,
        createdAt: at,
        statusEventId: moved.id,
      });
    }
  }

  await addItems(db, created.id, sectorId, spec.items);
  for (const comment of spec.comments) {
    await insertRequestComment(db, {
      requestId: created.id,
      authorId: users[comment.by],
      body: comment.body,
      createdAt: detailInstant(comment.at),
    });
  }
  return { request: created.id };
}

const separacao: StateSeeder = (db, ctx) => seedDetail(db, ctx, "separacao");
const parada: StateSeeder = (db, ctx) => seedDetail(db, ctx, "parada");
const entregue: StateSeeder = (db, ctx) => seedDetail(db, ctx, "entregue");
const cancelada: StateSeeder = (db, ctx) => seedDetail(db, ctx, "cancelada");

// A de separação com o setor ULD desligado: sem Mudar status, sem compositor e sem "Apagar" (o `resetVariable` o reativa).
const inativo: StateSeeder = async (db, ctx) => {
  const result = await seedDetail(db, ctx, "separacao");
  const sectorId = await sectorIdByName(db, DETAIL_REQUESTS.separacao.sector);
  await db.update(sector).set({ active: false }).where(eq(sector.id, sectorId));
  return result;
};

export const SOLICITACAO_DETALHE_STATES: Record<string, StateSeeder> = {
  separacao,
  parada,
  entregue,
  cancelada,
  inativo,
};
