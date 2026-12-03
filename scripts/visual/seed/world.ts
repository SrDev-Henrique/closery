// O mundo visual (spec §5.4): setores, turnos, itens, destinos e um convite por pessoa fictícia, e a
// parte variável que cada estado zera antes de se montar. Só o vocabulário inventado de
// scripts/visual/vocabulary.mjs, nada de protótipo. Recebe `db` por parâmetro: a CLI passa o banco
// da 54332 (conferido por assertVisualDbUrl), o teste passa o PGlite.
import {
  and,
  count,
  eq,
  inArray,
  isNotNull,
  isNull,
  not,
  notInArray,
  or,
  sql,
} from "drizzle-orm";

import { passkey, user } from "@/db/schema/auth";
import { destination, item, shift } from "@/db/schema/catalog";
import {
  handover,
  handoverCorrection,
  handoverItem,
} from "@/db/schema/handovers";
import { invite } from "@/db/schema/invites";
import {
  request,
  requestComment,
  requestItem,
  requestStatusEvent,
} from "@/db/schema/requests";
import { sector } from "@/db/schema/sectors";
import {
  addDays,
  saoPauloParts,
  todayInSaoPaulo,
} from "@/features/handovers/saoPaulo";

import {
  insertDestination,
  insertInvite,
  insertItem,
  insertSector,
  insertShift,
} from "../../../test/fixtures";
import {
  VISUAL_DESTINATIONS,
  VISUAL_ITEMS,
  VISUAL_PEOPLE,
  VISUAL_SECTORS,
  VISUAL_SHIFTS,
} from "../vocabulary.mjs";

export type SeedDb = Parameters<typeof insertSector>[0];
export type PersonKey = keyof typeof VISUAL_PEOPLE;
export type WorldFile = {
  sectors: Record<string, string>;
  invites: Record<PersonKey, string>;
};

/** O setor dos estados quando o `--setor` não vem (e o dos convites dos operadores). */
export const DEFAULT_SECTOR = "ULD";

// Turnos "antigos": o histórico só gera "sem passagem" a partir do createdAt do turno.
export const SHIFTS_CREATED_AT = new Date("2026-10-01T12:00:00Z");
const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;
const MINUTES_PER_DAY = 1440;

/**
 * O mundo inteiro, uma vez: 4 setores, 3 turnos em cada, 9 itens, 5 destinos e um convite por
 * pessoa (a Ana admin, sem setor; os operadores no ULD). Lança se o banco já tem setores.
 */
export async function seedBase(db: SeedDb): Promise<WorldFile> {
  return db.transaction(async (tx) => {
    const [existing] = await tx.select({ total: count() }).from(sector);
    if ((existing?.total ?? 0) > 0) {
      throw new Error(
        "o banco visual já tem setores: o base roda uma vez (para recomeçar, pare o visual:db e apague .git/sdd/visual-db/pgdata)",
      );
    }

    const sectors: Record<string, string> = {};
    for (const { name, color } of VISUAL_SECTORS) {
      const created = await insertSector(tx, name, { color });
      sectors[name] = created.id;
      for (const [index, turn] of VISUAL_SHIFTS.entries()) {
        await insertShift(tx, {
          sectorId: created.id,
          name: turn.name,
          startsAt: turn.startsAt,
          endsAt: turn.endsAt,
          sortOrder: index + 1,
          createdAt: SHIFTS_CREATED_AT,
        });
      }
      for (const [index, itemName] of (VISUAL_ITEMS[name] ?? []).entries()) {
        await insertItem(tx, {
          sectorId: created.id,
          name: itemName,
          unit: "unidade",
          kind: "control",
          sortOrder: index + 1,
        });
      }
    }
    for (const name of VISUAL_DESTINATIONS) {
      await insertDestination(tx, { name });
    }

    const operatorsSector = sectors[DEFAULT_SECTOR];
    if (!operatorsSector) {
      throw new Error(`setor ${DEFAULT_SECTOR} não existe no vocabulário`);
    }
    const invites = {} as Record<PersonKey, string>;
    for (const key of Object.keys(VISUAL_PEOPLE) as PersonKey[]) {
      const person = VISUAL_PEOPLE[key];
      const { token } = await insertInvite(tx, {
        role: person.role,
        sectorId: person.role === "admin" ? null : operatorsSector,
      });
      invites[key] = token;
    }
    return { sectors, invites };
  });
}

type BaseSector = { id: string; name: string };

/**
 * Os setores do banco divididos em "do mundo base" (pelo nome, sem diferença de caixa; `name` é o do
 * vocabulário) e "de fora" (só os ids): o que um estado "cheio" acrescentou ou a Ana criou na tela.
 */
async function splitSectors(
  db: SeedDb,
): Promise<{ base: BaseSector[]; extraIds: string[] }> {
  const canonical = new Map(
    VISUAL_SECTORS.map((entry) => [entry.name.toLowerCase(), entry.name]),
  );
  const rows = await db
    .select({ id: sector.id, name: sector.name })
    .from(sector);
  const base: BaseSector[] = [];
  const extraIds: string[] = [];
  for (const row of rows) {
    const name = canonical.get(row.name.toLowerCase());
    if (name) base.push({ id: row.id, name });
    else extraIds.push(row.id);
  }
  return { base, extraIds };
}

const lowerOf = (value: string) => value.toLowerCase();

/**
 * Apaga tudo o que não é do mundo base, na ordem das chaves estrangeiras: passkeys, convites de fora (os
 * que alguém criou, `invited_by` preenchido, e os de setor de fora), pessoas fora de `VISUAL_PEOPLE` (as
 * sessões e contas saem em cascata), turnos e itens que o vocabulário não tem, setores de fora e
 * destinos de fora. As passagens e solicitações já foram apagadas antes (nada mais aponta para o que
 * sai). As pessoas do mundo base que ficaram num setor de fora voltam para o ULD.
 */
async function removeExtras(db: SeedDb): Promise<void> {
  const { base, extraIds } = await splitSectors(db);

  await db.delete(passkey);
  await db
    .delete(invite)
    .where(
      or(
        isNotNull(invite.invitedBy),
        extraIds.length > 0 ? inArray(invite.sectorId, extraIds) : undefined,
      ),
    );
  await db.delete(user).where(
    notInArray(
      user.email,
      Object.values(VISUAL_PEOPLE).map((person) => person.email),
    ),
  );
  if (extraIds.length > 0) {
    const home = base.find((entry) => entry.name === DEFAULT_SECTOR);
    if (home) {
      await db
        .update(user)
        .set({ sectorId: home.id })
        .where(
          and(eq(user.role, "operator"), inArray(user.sectorId, extraIds)),
        );
    }
    await db
      .update(user)
      .set({ sectorId: null })
      .where(and(eq(user.role, "admin"), inArray(user.sectorId, extraIds)));
  }

  if (base.length > 0) {
    const keepShifts = and(
      inArray(
        shift.sectorId,
        base.map((entry) => entry.id),
      ),
      inArray(
        sql`lower(${shift.name})`,
        VISUAL_SHIFTS.map((turn) => lowerOf(turn.name)),
      ),
    );
    if (keepShifts) await db.delete(shift).where(not(keepShifts));
    const keepItems = or(
      ...base.map((entry) =>
        and(
          eq(item.sectorId, entry.id),
          inArray(
            sql`lower(${item.name})`,
            (VISUAL_ITEMS[entry.name] ?? []).map(lowerOf),
          ),
        ),
      ),
    );
    if (keepItems) await db.delete(item).where(not(keepItems));
  }
  if (extraIds.length > 0) {
    await db.delete(sector).where(inArray(sector.id, extraIds));
  }
  await db
    .delete(destination)
    .where(
      notInArray(
        sql`lower(${destination.name})`,
        VISUAL_DESTINATIONS.map(lowerOf),
      ),
    );
}

/**
 * Recria, por nome (idempotente: só o que falta), o que um estado "vazio" apagou do mundo base: os turnos
 * e os itens de cada setor do vocabulário (na ordem dele, com o `createdAt` antigo dos turnos) e os
 * destinos. Os setores e as pessoas nunca saem: o `seedState` os procura antes de zerar.
 */
async function restoreBaseCatalog(db: SeedDb): Promise<void> {
  const { base } = await splitSectors(db);
  const baseIds = base.map((entry) => entry.id);

  if (baseIds.length > 0) {
    const haveShifts = new Set(
      (
        await db
          .select({ sectorId: shift.sectorId, name: shift.name })
          .from(shift)
          .where(inArray(shift.sectorId, baseIds))
      ).map((row) => `${row.sectorId}|${lowerOf(row.name)}`),
    );
    const missingShifts = base.flatMap((entry) =>
      VISUAL_SHIFTS.flatMap((turn, index) =>
        haveShifts.has(`${entry.id}|${lowerOf(turn.name)}`)
          ? []
          : [
              {
                sectorId: entry.id,
                name: turn.name,
                startsAt: turn.startsAt,
                endsAt: turn.endsAt,
                sortOrder: index + 1,
                createdAt: SHIFTS_CREATED_AT,
              },
            ],
      ),
    );
    if (missingShifts.length > 0) await db.insert(shift).values(missingShifts);

    const haveItems = new Set(
      (
        await db
          .select({ sectorId: item.sectorId, name: item.name })
          .from(item)
          .where(inArray(item.sectorId, baseIds))
      ).map((row) => `${row.sectorId}|${lowerOf(row.name)}`),
    );
    const missingItems = base.flatMap((entry) =>
      (VISUAL_ITEMS[entry.name] ?? []).flatMap((name, index) =>
        haveItems.has(`${entry.id}|${lowerOf(name)}`)
          ? []
          : [
              {
                sectorId: entry.id,
                name,
                unit: "unidade",
                kind: "control" as const,
                sortOrder: index + 1,
              },
            ],
      ),
    );
    if (missingItems.length > 0) await db.insert(item).values(missingItems);
  }

  const haveDestinations = new Set(
    (await db.select({ name: destination.name }).from(destination)).map((row) =>
      lowerOf(row.name),
    ),
  );
  const missingDestinations = VISUAL_DESTINATIONS.filter(
    (name) => !haveDestinations.has(lowerOf(name)),
  ).map((name) => ({ name }));
  if (missingDestinations.length > 0) {
    await db.insert(destination).values(missingDestinations);
  }
}

/**
 * A parte variável, zerada antes de cada estado: passagens, solicitações e o histórico delas; tudo o que
 * não é do mundo base (passkeys, convites criados por alguém, pessoas fora de `VISUAL_PEOPLE`, setores,
 * turnos, itens e destinos de fora: o que os estados "cheio" das telas de cadastro acrescentam) e, de
 * volta, o que um estado "vazio" apagou do mundo base (turnos, itens e destinos, recriados por nome);
 * todos os turnos ativos e com o `createdAt` do mundo base (os estados o mexem para limitar os pares da
 * fonte e o próximo não pode herdar); todos os setores e itens ativos (`sem-itens` e `resumo-inativo`
 * da Passagem de turno os desligam); todas as pessoas ativas; todos os destinos ativos (`solicitacoes:varias` e `:poucas`
 * desativam o Box 7); os itens de volta a `control` em `unidade`; os convites pendentes cancelados (o primeiro acesso exige zero pendentes).
 * Os setores e as quatro pessoas do mundo base nunca saem (os ids deles ficam); um turno, item ou destino recriado ganha id novo.
 */
export async function resetVariable(db: SeedDb): Promise<void> {
  await db.delete(requestComment);
  await db.delete(requestStatusEvent);
  await db.delete(requestItem);
  await db.delete(request);
  await db.delete(handoverCorrection);
  await db.delete(handoverItem);
  await db.delete(handover);
  await removeExtras(db);
  await restoreBaseCatalog(db);
  await db.update(shift).set({ active: true, createdAt: SHIFTS_CREATED_AT });
  await db.update(sector).set({ active: true });
  await db.update(destination).set({ active: true });
  await db.update(user).set({ deactivatedAt: null });
  await db.update(item).set({ kind: "control", unit: "unidade", active: true });
  await db
    .update(invite)
    .set({ cancelledAt: new Date() })
    .where(and(isNull(invite.usedAt), isNull(invite.cancelledAt)));
}

/** Id do setor pelo nome; lança "setor <nome> não existe". */
export async function sectorIdByName(
  db: SeedDb,
  name: string,
): Promise<string> {
  const [row] = await db
    .select({ id: sector.id })
    .from(sector)
    .where(eq(sector.name, name));
  if (!row) throw new Error(`setor ${name} não existe`);
  return row.id;
}

/** Id da pessoa pelo e-mail; lança se ela ainda não se cadastrou. */
export async function userIdByEmail(
  db: SeedDb,
  email: string,
): Promise<string> {
  const [row] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, email));
  if (!row) {
    throw new Error(
      `usuário ${email} não existe (cadastre com bun run visual:people)`,
    );
  }
  return row.id;
}

/** Id do destino pelo nome; lança "destino <nome> não existe". */
export async function destinationIdByName(
  db: SeedDb,
  name: string,
): Promise<string> {
  const [row] = await db
    .select({ id: destination.id })
    .from(destination)
    .where(eq(destination.name, name));
  if (!row) throw new Error(`destino ${name} não existe`);
  return row.id;
}

/**
 * Hoje (o dia de São Paulo de `now`) às HH:MM de São Paulo. O palpite é UTC−3; a hora de parede que
 * o Intl devolve corrige se o fuso mudar.
 */
export function saoPauloAt(hhmm: string, now: Date = new Date()): Date {
  const match = HHMM.exec(hhmm);
  if (!match) throw new RangeError(`horário inválido: "${hhmm}" (HH:MM)`);
  const date = todayInSaoPaulo(now);
  const target = Number(match[1]) * 60 + Number(match[2]);
  const guess = new Date(`${date}T${hhmm}:00-03:00`);
  const parts = saoPauloParts(guess);
  let dayShift = 0;
  if (parts.date < date) dayShift = -MINUTES_PER_DAY;
  if (parts.date > date) dayShift = MINUTES_PER_DAY;
  const delta = dayShift + parts.minutes - target;
  return delta === 0 ? guess : new Date(guess.getTime() - delta * 60_000);
}

/** O dia de São Paulo de `now`, andado `offsetDays` dias: "YYYY-MM-DD". */
export function saoPauloDate(now: Date, offsetDays = 0): string {
  return addDays(todayInSaoPaulo(now), offsetDays);
}
