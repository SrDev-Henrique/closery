// Estados visuais de Solicitações (handoff #4, refeita). O protótipo gera as 76 solicitações com um aleatório
// determinístico (`rnd`) e datas relativas a 27/11/2026; o seed reproduz o mesmo gerador, portado abaixo
// (`protoRequests`), no mundo do seed: as quatro pessoas, os quatro setores (`i % 4`), os destinos do
// vocabulário (o Box 7 fica inativo depois de inserir), dois "outro destino" inventados e os itens de cada setor
// (os três do ULD; nos outros, os dois primeiros). "Poucas" são as 16 primeiras; "vazio" não semeia nada. A
// origem (passagem) fica de fora: só o preview a mostra (F). Datas relativas a `ctx.now` (o relógio visual).
import { eq } from "drizzle-orm";

import { destination, item } from "@/db/schema/catalog";
import type { RequestStatus } from "@/lib/requestStatuses";
import {
  insertRequest,
  insertRequestComment,
  insertRequestEvent,
  insertRequestItem,
} from "../../../../test/fixtures";
import {
  REQUEST_COMMENTS,
  REQUEST_DESCRIPTIONS,
  REQUEST_OTHER_DESTINATIONS,
  REQUEST_REASONS,
  VISUAL_DESTINATIONS,
  VISUAL_PEOPLE,
  VISUAL_SECTORS,
} from "../../vocabulary.mjs";
import {
  type PersonKey,
  type SeedDb,
  saoPauloDate,
  sectorIdByName,
  userIdByEmail,
} from "../world";
import type { StateContext, StateSeeder } from "./index";

/** As solicitações do estado "varias" e as do "poucas" (as primeiras). */
export const PROTO_REQUESTS = 76;
export const FEW_REQUESTS = 16;

// As quatro pessoas do protótipo, na ordem dele (o índice faz parte do sorteio).
const PEOPLE: readonly PersonKey[] = ["ana", "bruno", "carla", "diego"];
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
// A mudança de status é sempre ao meio-dia: com o relógio às 18:00, os dias no status e a parada (mais de 72 h)
// dão o `dis` e o `dis >= 3` do protótipo, e a deriva do relógio (até 18 h) não muda nenhum dos dois.
const STATUS_CLOCK = "12:00";
// Quando a criação cai no mesmo dia da mudança de status, o horário do gerador é cortado aqui para nunca ficar
// depois do meio-dia (`request_status_changed_after_created`).
const LATEST_CREATED_CLOCK = "11:59";

const rnd = (n: number) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const pad = (n: number) => String(n).padStart(2, "0");

/** O item da lista na posição `index` (volta ao começo se passar do fim). Lança se a lista é vazia. */
function pick<T>(list: readonly T[], index: number): T {
  const value = list[index % list.length];
  if (value === undefined) throw new Error("lista de vocabulário vazia");
  return value;
}

const personAt = (index: number): PersonKey => pick(PEOPLE, index);

/** O `hm(seed, min)` do protótipo: "HH:MM" com a hora entre `min` e `min + 13`. */
const clockAt = (seed: number, min: number) =>
  `${pad(min + Math.floor(rnd(seed) * 14))}:${pad(Math.floor(rnd(seed + 1) * 60))}`;

export type ProtoRequest = {
  /** O `i` do gerador (0 a 75). */
  index: number;
  /** O índice do setor em VISUAL_SECTORS (`i % 4`: ULD 0, Carga 1, Operações 2, Rampa 3). */
  sectorIndex: number;
  status: RequestStatus;
  /** Os dias no status (`dis`). */
  daysInStatus: number;
  /** Os dias desde a criação (`created`), nunca menos que os dias no status. */
  daysSinceCreated: number;
  /** O destino da lista (índice em VISUAL_DESTINATIONS), ou null quando é o "Outro". */
  destinationIndex: number | null;
  destinationOther: string | null;
  /** `position` é o lugar do item entre os do setor; `quantity` vai de 1 a 30. */
  items: readonly { position: number; quantity: number }[];
  /** Comentários comuns (o motivo da cancelada não entra aqui). */
  commentCount: number;
  description: string;
  creator: PersonKey;
  /** Quem moveu para "em trânsito" (e quem cancelou). */
  mover: PersonKey;
  /** Quem entregou. */
  closer: PersonKey;
  /** "HH:MM" da criação, de 06:00 a 19:59. */
  createdTime: string;
};

/**
 * As `count` primeiras solicitações do gerador do protótipo (o `ALL` do <script> das cópias), na ordem em que
 * ele as gera: a mesma semente dá a mesma solicitação nos dois lados. Puro.
 */
export function protoRequests(count: number): ProtoRequest[] {
  return Array.from({ length: count }, (_, i): ProtoRequest => {
    const draw = rnd(i + 1);
    const status: RequestStatus =
      draw < 0.34
        ? "requested"
        : draw < 0.5
          ? "in_transit"
          : draw < 0.92
            ? "delivered"
            : "cancelled";
    const open = status === "requested" || status === "in_transit";
    const daysInStatus = Math.floor(rnd(i + 7) * (open ? 7 : 46));
    const daysSinceCreated =
      daysInStatus + Math.floor(rnd(i + 9) * (open ? 2 : 5));
    const roll = rnd(i + 13);
    const listed = roll <= 0.9;
    const sectorIndex = i % 4;
    const positions = Array.from(
      { length: sectorIndex === 0 ? 3 : 2 },
      (_, position) => position,
    ).filter((position) => rnd(i * 5 + position + 3) > 0.64);
    return {
      index: i,
      sectorIndex,
      status,
      daysInStatus,
      daysSinceCreated,
      destinationIndex: listed
        ? Math.min(
            Math.floor((roll / 0.9) * VISUAL_DESTINATIONS.length),
            VISUAL_DESTINATIONS.length - 1,
          )
        : null,
      destinationOther: listed ? null : pick(REQUEST_OTHER_DESTINATIONS, i),
      // A quantidade usa o índice da linha DEPOIS do filtro, como o `.filter().map((it, j) => …)` do protótipo.
      items: positions.map((position, line) => ({
        position,
        quantity: 1 + Math.floor(rnd(i * 3 + line) * 30),
      })),
      commentCount:
        status === "cancelled"
          ? 0
          : Math.floor(rnd(i + 17) * 4) * (rnd(i + 19) > 0.5 ? 1 : 0),
      description: pick(REQUEST_DESCRIPTIONS, i * 7),
      creator: personAt(Math.floor(rnd(i + 23) * 4)),
      mover: personAt(i + 2),
      closer: personAt(i + 4),
      createdTime: clockAt(i + 29, 6),
    };
  });
}

/** O instante "HH:MM" (São Paulo) de `daysAgo` dias antes de hoje, nunca depois de `now` menos um minuto. */
function instant(now: Date, daysAgo: number, hhmm: string): Date {
  const at = new Date(`${saoPauloDate(now, -daysAgo)}T${hhmm}:00-03:00`);
  return at.getTime() >= now.getTime()
    ? new Date(now.getTime() - MINUTE_MS)
    : at;
}

async function seedRequests(
  db: SeedDb,
  ctx: StateContext,
  count: number,
): Promise<void> {
  const users = {} as Record<PersonKey, string>;
  for (const key of PEOPLE) {
    users[key] = await userIdByEmail(db, VISUAL_PEOPLE[key].email);
  }
  // Os itens de cada setor, na ordem do cadastro: a `position` do gerador indexa esta lista.
  const sectors: { id: string; items: string[] }[] = [];
  for (const { name } of VISUAL_SECTORS) {
    const id = await sectorIdByName(db, name);
    const rows = await db
      .select({ id: item.id })
      .from(item)
      .where(eq(item.sectorId, id))
      .orderBy(item.sortOrder, item.id);
    sectors.push({ id, items: rows.map((row) => row.id) });
  }
  const destinationIds = new Map(
    (
      await db
        .select({ id: destination.id, name: destination.name })
        .from(destination)
    ).map((row) => [row.name, row.id]),
  );

  for (const row of protoRequests(count)) {
    const sector = pick(sectors, row.sectorIndex);
    const createdClock =
      row.daysSinceCreated === row.daysInStatus &&
      row.createdTime > LATEST_CREATED_CLOCK
        ? LATEST_CREATED_CLOCK
        : row.createdTime;
    const createdAt = instant(ctx.now, row.daysSinceCreated, createdClock);
    const changed = instant(ctx.now, row.daysInStatus, STATUS_CLOCK);
    const statusChangedAt =
      changed.getTime() < createdAt.getTime() ? createdAt : changed;

    const destinationName =
      row.destinationIndex === null
        ? null
        : pick(VISUAL_DESTINATIONS, row.destinationIndex);
    const destinationId =
      destinationName === null
        ? undefined
        : destinationIds.get(destinationName);
    if (destinationName !== null && destinationId === undefined) {
      throw new Error(`destino ${destinationName} não existe`);
    }
    // Sem `events`: a fixture exige status_changed_at = created_at para "requested", e o protótipo tem
    // solicitadas com `dis` menor que `created`. A linha do tempo é gravada abaixo, à mão.
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: users[row.creator],
      ...(destinationId === undefined
        ? { destinationOther: row.destinationOther ?? "" }
        : { destinationId }),
      description: row.description,
      status: row.status,
      createdAt,
      statusChangedAt,
      events: false,
    });

    const move = (
      from: RequestStatus | null,
      to: RequestStatus,
      by: PersonKey,
      at: Date,
    ) =>
      insertRequestEvent(db, {
        requestId: created.id,
        fromStatus: from,
        toStatus: to,
        changedBy: users[by],
        changedAt: at,
      });
    await move(null, "requested", row.creator, createdAt);
    if (row.status === "in_transit") {
      await move("requested", "in_transit", row.mover, statusChangedAt);
    }
    if (row.status === "delivered") {
      const middle = new Date(
        createdAt.getTime() +
          Math.floor((statusChangedAt.getTime() - createdAt.getTime()) / 2),
      );
      await move("requested", "in_transit", row.mover, middle);
      await move("in_transit", "delivered", row.closer, statusChangedAt);
    }
    if (row.status === "cancelled") {
      const cancelled = await move(
        "requested",
        "cancelled",
        row.mover,
        statusChangedAt,
      );
      await insertRequestComment(db, {
        requestId: created.id,
        authorId: users[row.mover],
        body: pick(REQUEST_REASONS, row.index),
        createdAt: statusChangedAt,
        statusEventId: cancelled.id,
      });
    }

    for (const line of row.items) {
      const itemId = sector.items[line.position];
      if (itemId === undefined) {
        throw new Error(
          `o setor ${pick(VISUAL_SECTORS, row.sectorIndex).name} não tem o item ${line.position + 1}`,
        );
      }
      await insertRequestItem(db, {
        requestId: created.id,
        itemId,
        quantity: line.quantity,
      });
    }

    for (let j = 0; j < row.commentCount; j++) {
      await insertRequestComment(db, {
        requestId: created.id,
        authorId: users[personAt(row.index + j * 2 + 1)],
        body: pick(REQUEST_COMMENTS, row.index + j),
        createdAt: new Date(
          Math.min(
            createdAt.getTime() + (j + 1) * HOUR_MS,
            ctx.now.getTime() - MINUTE_MS,
          ),
        ),
      });
    }
  }

  // O Box 7 (o quinto destino do vocabulário) é o inativo do protótipo: o "(inativo)" da lista de Destino.
  if (count > 0) {
    await db
      .update(destination)
      .set({ active: false })
      .where(eq(destination.name, pick(VISUAL_DESTINATIONS, 4)));
  }
}

const many: StateSeeder = (db, ctx) => seedRequests(db, ctx, PROTO_REQUESTS);
const few: StateSeeder = (db, ctx) => seedRequests(db, ctx, FEW_REQUESTS);
const empty: StateSeeder = async () => {};

export const SOLICITACOES_STATES: Record<string, StateSeeder> = {
  varias: many,
  poucas: few,
  vazio: empty,
};
