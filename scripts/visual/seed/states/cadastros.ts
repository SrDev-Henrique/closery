// Os estados `vazio` e `cheio` das telas de cadastro do admin (Destinos, Setores, Turnos, Itens, Equipe e o hub
// Administração), para o painel de Tweaks do app visual. Cada um roda depois do `resetVariable` (o `seedState`
// chama), que já apagou tudo o que não é do mundo base e recriou o que um vazio apagou: por isso nenhum estado
// daqui deixa nada para o próximo e nenhum precisa se desfazer.
//
// "Vazio" é a lista que a tela mostra sem linhas, quando nenhuma chave estrangeira impede. Setores, as pessoas e
// o ULD que elas habitam não se apagam (o `seedState` os procura antes de zerar e o id deles fica): o vazio de
// Setores é "todos desativados" (a tela mostra "Nenhum setor ainda." e os inativos embaixo) e o de Equipe é o
// mundo sem nenhum convite pendente (as quatro pessoas ficam). "Cheio" passa de uma página (50 no admin), com
// nomes de comprimentos bem diferentes (vocabulário `TWEAKS_TEXTS`), inativos no meio e as contagens dos cartões.
import { eq, inArray, ne, sql } from "drizzle-orm";

import { user } from "@/db/schema/auth";
import { destination, item, shift } from "@/db/schema/catalog";
import { sector } from "@/db/schema/sectors";
import { SECTOR_COLORS } from "@/features/sectors/colors";

import { insertInvite } from "../../../../test/fixtures";
import { TWEAKS_TEXTS, VISUAL_PEOPLE } from "../../vocabulary.mjs";
import { PROFILE_COMPLETED_AT, storedOf, teamMemberCombo } from "../profiles";
import { type SeedDb, userIdByEmail } from "../world";
import type { StateContext, StateSeeder } from "./index";

const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTES_PER_DAY = 1440;
// De quantos em quantos o item da lista vem desativado (o último de cada grupo): o "cheio" mostra os dois selos.
const INACTIVE_EVERY = {
  destinations: 6,
  sectors: 8,
  shifts: 9,
  items: 10,
  people: 6,
} as const;
const FIRST_SHIFT_MINUTE = 6 * 60;
const SHIFT_START_STEP = 97;
const MIN_SHIFT_HOURS = 4;
const SHIFT_HOURS_SPAN = 9;
const ADMIN_EVERY = 12;
const UNLABELED_INVITE_EVERY = 7;
const ADMIN_INVITE_EVERY = 9;
const INVITE_STEP_MS = 37 * 60 * 1000;

const isActive = (index: number, every: number) => (index + 1) % every !== 0;
const pad = (n: number) => String(n).padStart(2, "0");

/** O instante do dia em minutos como "HH:MM". */
function clock(minutes: number): string {
  const wrapped =
    ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return `${pad(Math.floor(wrapped / 60))}:${pad(wrapped % 60)}`;
}

/** Os destinos de fora (63): um de cada seis desativado. */
export async function addDestinations(db: SeedDb): Promise<void> {
  await db.insert(destination).values(
    TWEAKS_TEXTS.destinations.map((name, index) => ({
      name,
      active: isActive(index, INACTIVE_EVERY.destinations),
    })),
  );
}

/**
 * Os setores de fora (até `count`; todos por padrão), com as cores da paleta em ordem e um de cada oito
 * desativado. Devolve o id e o estado de cada um, na ordem do vocabulário.
 */
export async function addSectors(
  db: SeedDb,
  count: number = TWEAKS_TEXTS.sectors.length,
): Promise<{ id: string; name: string; active: boolean }[]> {
  return db
    .insert(sector)
    .values(
      TWEAKS_TEXTS.sectors.slice(0, count).map((name, index) => ({
        name,
        color: SECTOR_COLORS[index % SECTOR_COLORS.length] ?? "lilac",
        active: isActive(index, INACTIVE_EVERY.sectors),
      })),
    )
    .returning({ id: sector.id, name: sector.name, active: sector.active });
}

/** Os ids de todos os setores do banco (no `cheio`, depois do reset: os do mundo base). */
export async function sectorIds(db: SeedDb): Promise<string[]> {
  return (await db.select({ id: sector.id }).from(sector)).map((row) => row.id);
}

/**
 * `perSector` turnos de fora em cada setor, depois dos que o setor já tem: horários que variam (começo a cada 97
 * minutos, de 4 a 12 horas; alguns passam da meia-noite e muitos se sobrepõem) e um de cada nove desativado.
 */
export async function addShifts(
  db: SeedDb,
  sectorIdList: string[],
  perSector: number,
): Promise<void> {
  if (sectorIdList.length === 0) return;
  const maxima = await db
    .select({
      sectorId: shift.sectorId,
      max: sql<number>`coalesce(max(${shift.sortOrder}), 0)::int`,
    })
    .from(shift)
    .where(inArray(shift.sectorId, sectorIdList))
    .groupBy(shift.sectorId);
  const last = new Map(maxima.map((row) => [row.sectorId, row.max]));
  const rows = sectorIdList.flatMap((sectorId) =>
    TWEAKS_TEXTS.shifts.slice(0, perSector).map((name, index) => {
      const start = FIRST_SHIFT_MINUTE + index * SHIFT_START_STEP;
      const hours = MIN_SHIFT_HOURS + (index % SHIFT_HOURS_SPAN);
      return {
        sectorId,
        name,
        startsAt: clock(start),
        endsAt: clock(start + hours * 60),
        sortOrder: (last.get(sectorId) ?? 0) + index + 1,
        active: isActive(index, INACTIVE_EVERY.shifts),
      };
    }),
  );
  if (rows.length > 0) await db.insert(shift).values(rows);
}

/**
 * `perSector` itens de fora em cada setor, depois dos que o setor já tem: as unidades da lista e as de texto
 * livre (a mais comprida tem os 20 caracteres do limite), um de cada quatro de estoque e um de cada dez
 * desativado.
 */
export async function addItems(
  db: SeedDb,
  sectorIdList: string[],
  perSector: number,
): Promise<void> {
  if (sectorIdList.length === 0) return;
  const { names, units } = TWEAKS_TEXTS.items;
  const maxima = await db
    .select({
      sectorId: item.sectorId,
      max: sql<number>`coalesce(max(${item.sortOrder}), 0)::int`,
    })
    .from(item)
    .where(inArray(item.sectorId, sectorIdList))
    .groupBy(item.sectorId);
  const last = new Map(maxima.map((row) => [row.sectorId, row.max]));
  const rows = sectorIdList.flatMap((sectorId) =>
    names.slice(0, perSector).map((name, index) => ({
      sectorId,
      name,
      unit: units[index % units.length] ?? "unidade",
      kind: index % 4 === 3 ? ("stock" as const) : ("control" as const),
      sortOrder: (last.get(sectorId) ?? 0) + index + 1,
      active: isActive(index, INACTIVE_EVERY.items),
    })),
  );
  if (rows.length > 0) await db.insert(item).values(rows);
}

/**
 * As primeiras `count` pessoas de fora do vocabulário, com id fixo e o perfil concluído com a combinação de avatar do
 * índice dela (`teamMemberCombo`: a mesma em toda aplicação e nunca igual à de outra pessoa, nem às quatro do mundo).
 * Um administrador a cada doze (sem setor, se `admins`; nunca um dos desativados); os operadores se repartem pelos setores
 * dados; uma a cada seis desativada (há 1 a 60 dias).
 */
export async function addPeople(
  db: SeedDb,
  ctx: StateContext,
  options: { count: number; sectorIdList: string[]; admins: boolean },
): Promise<void> {
  const { count, sectorIdList, admins } = options;
  if (sectorIdList.length === 0) return;
  const rows = TWEAKS_TEXTS.people.slice(0, count).map((person, index) => {
    const asAdmin = admins && index % ADMIN_EVERY === ADMIN_EVERY / 2;
    const { face, bg } = storedOf(teamMemberCombo(index));
    return {
      id: `visual-tweaks-pessoa-${pad(index + 1)}`,
      name: person.name,
      email: person.email,
      avatarFace: face,
      avatarBg: bg,
      profileCompletedAt: PROFILE_COMPLETED_AT,
      role: asAdmin ? ("admin" as const) : ("operator" as const),
      sectorId: asAdmin
        ? null
        : (sectorIdList[index % sectorIdList.length] ?? null),
      deactivatedAt: isActive(index, INACTIVE_EVERY.people)
        ? null
        : new Date(ctx.now.getTime() - ((index % 60) + 1) * DAY_MS),
    };
  });
  if (rows.length > 0) await db.insert(user).values(rows);
}

/**
 * `count` convites pendentes criados pela Ana (do mais novo ao mais velho, a cada 37 minutos): operadores nos
 * setores dados e um administrador a cada nove; um de cada sete sem nome de referência. Todos válidos (a
 * validade é de 7 dias a partir da criação).
 */
export async function addInvites(
  db: SeedDb,
  ctx: StateContext,
  options: { count: number; sectorIdList: string[] },
): Promise<void> {
  const { count, sectorIdList } = options;
  if (sectorIdList.length === 0) return;
  const ana = await userIdByEmail(db, VISUAL_PEOPLE.ana.email);
  let nextLabel = 0;
  for (let index = 0; index < count; index++) {
    const createdAt = new Date(ctx.now.getTime() - index * INVITE_STEP_MS);
    const asAdmin = (index + 1) % ADMIN_INVITE_EVERY === 0;
    const unlabeled = (index + 1) % UNLABELED_INVITE_EVERY === 0;
    await insertInvite(db, {
      role: asAdmin ? "admin" : "operator",
      sectorId: asAdmin
        ? null
        : (sectorIdList[index % sectorIdList.length] ?? null),
      inviteeLabel: unlabeled
        ? null
        : (TWEAKS_TEXTS.inviteLabels[
            nextLabel++ % TWEAKS_TEXTS.inviteLabels.length
          ] ?? null),
      invitedBy: ana,
      now: createdAt,
      createdAt,
    });
  }
}

/** Os setores que a Equipe e o hub oferecem a quem convida: os ativos. */
async function activeSectorIds(db: SeedDb): Promise<string[]> {
  return (
    await db
      .select({ id: sector.id })
      .from(sector)
      .where(eq(sector.active, true))
  ).map((row) => row.id);
}

// Quantos de cada coisa cada "cheio" acrescenta (o mundo base já tem 4 setores, 3 turnos por setor, 9 itens, 5 destinos e 4 pessoas).
const SECTORS_WITH_PEOPLE = 9;
const SECTOR_PEOPLE = 16;
const SECTOR_INVITES = 12;
const SHIFTS_PER_SECTOR = 56;
const ITEMS_PER_SECTOR = 56;
const TEAM_PEOPLE = TWEAKS_TEXTS.people.length;
const TEAM_INVITES = 57;
const HUB_SECTORS = 24;
const HUB_SHIFTS_PER_SECTOR = 8;
const HUB_ITEMS_PER_SECTOR = 10;
const HUB_INVITES = 30;

export const DESTINOS_STATES: Record<"vazio" | "cheio", StateSeeder> = {
  // Nenhum destino (o reset recria os cinco do mundo no próximo estado): "Nenhum destino ainda."
  vazio: async (db) => {
    await db.delete(destination);
  },
  // Os 5 do mundo e 63 de fora: 68 destinos, 50 na primeira página, e os desativados no fim.
  cheio: async (db) => {
    await addDestinations(db);
  },
};

export const SETORES_STATES: Record<"vazio" | "cheio", StateSeeder> = {
  // Os setores não saem (as pessoas moram neles): todos desativados. A tela mostra "Nenhum setor ainda." e os
  // quatro, inativos, embaixo.
  vazio: async (db) => {
    await db.update(sector).set({ active: false });
  },
  // Os 4 do mundo e 54 de fora (58, as cinco cores, os desativados na segunda página), com pessoas e convites
  // pendentes em alguns, para os contadores dos cartões.
  cheio: async (db, ctx) => {
    const created = await addSectors(db);
    const withPeople = created
      .filter((row) => row.active)
      .slice(0, SECTORS_WITH_PEOPLE)
      .map((row) => row.id);
    await addPeople(db, ctx, {
      count: SECTOR_PEOPLE,
      sectorIdList: withPeople,
      admins: false,
    });
    await addInvites(db, ctx, {
      count: SECTOR_INVITES,
      sectorIdList: withPeople,
    });
  },
};

export const TURNOS_STATES: Record<"vazio" | "cheio", StateSeeder> = {
  // Nenhum turno em nenhum setor (o reset recria os três do mundo em cada setor): "Nenhum turno em <setor>."
  vazio: async (db) => {
    await db.delete(shift);
  },
  // 56 turnos de fora em cada um dos 4 setores (59 em cada, 50 na primeira página).
  cheio: async (db) => {
    await addShifts(db, await sectorIds(db), SHIFTS_PER_SECTOR);
  },
};

export const ITENS_STATES: Record<"vazio" | "cheio", StateSeeder> = {
  // Nenhum item em nenhum setor (o reset recria os do mundo): "Nenhum item em <setor>."
  vazio: async (db) => {
    await db.delete(item);
  },
  // 56 itens de fora em cada um dos 4 setores (de 57 a 59 em cada), com estoque e controle, unidades e nomes de
  // todos os tamanhos.
  cheio: async (db) => {
    await addItems(db, await sectorIds(db), ITEMS_PER_SECTOR);
  },
};

export const EQUIPE_STATES: Record<"vazio" | "cheio", StateSeeder> = {
  // As quatro pessoas do mundo não saem (a Ana é quem olha e as outras o `seedState` procura): o vazio é o
  // mundo sem convite pendente ("Nenhum convite pendente.", que o reset já garante). Nada a acrescentar.
  vazio: async () => undefined,
  // 4 do mundo e 58 de fora (62; admins, operadores nos 4 setores, uma a cada seis desativada) e 57 convites
  // pendentes (a segunda página dos convites).
  cheio: async (db, ctx) => {
    const sectorIdList = await activeSectorIds(db);
    await addPeople(db, ctx, {
      count: TEAM_PEOPLE,
      sectorIdList,
      admins: true,
    });
    await addInvites(db, ctx, { count: TEAM_INVITES, sectorIdList });
  },
};

export const ADMINISTRACAO_STATES: Record<"vazio" | "cheio", StateSeeder> = {
  // O primeiro acesso: só a Ana ativa, nenhum setor, destino nem convite ativos (o hub conta só ativos). Nada
  // é apagado: setores, destinos e as outras pessoas só ficam desativados.
  vazio: async (db, ctx) => {
    const ana = await userIdByEmail(db, VISUAL_PEOPLE.ana.email);
    await db.update(sector).set({ active: false });
    await db.update(destination).set({ active: false });
    await db
      .update(user)
      .set({ deactivatedAt: ctx.now })
      .where(ne(user.id, ana));
  },
  // Contagens de três dígitos: 28 setores (3 desativados), turnos e itens em todos, 68 destinos, 62 pessoas
  // (as desativadas fora da conta) e 30 convites pendentes.
  cheio: async (db, ctx) => {
    await addSectors(db, HUB_SECTORS);
    await addDestinations(db);
    const everySector = await sectorIds(db);
    await addShifts(db, everySector, HUB_SHIFTS_PER_SECTOR);
    await addItems(db, everySector, HUB_ITEMS_PER_SECTOR);
    const sectorIdList = await activeSectorIds(db);
    await addPeople(db, ctx, {
      count: TEAM_PEOPLE,
      sectorIdList,
      admins: true,
    });
    await addInvites(db, ctx, { count: HUB_INVITES, sectorIdList });
  },
};
