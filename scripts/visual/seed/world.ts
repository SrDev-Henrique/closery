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
  setSetupCompletedAt,
} from "../../../test/fixtures";
import {
  VISUAL_DESTINATIONS,
  VISUAL_ITEMS,
  VISUAL_PEOPLE,
  VISUAL_SECTORS,
  VISUAL_SHIFTS,
} from "../vocabulary.mjs";
import {
  PROFILE_COMPLETED_AT,
  personCombo,
  storedOf,
  VISUAL_PERSON_KEYS,
} from "./profiles";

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

/**
 * Quando o mundo visual concluiu a configuração inicial (`operation_settings.setup_completed_at`): o mesmo instante
 * antigo dos turnos, antes de qualquer dado dos estados. Sem ele o app visual levaria a Ana a `/configuracao` em toda
 * página: o `seedBase` e o `resetVariable` o gravam, e só os estados `onboarding:*` o apagam.
 */
export const SETUP_COMPLETED_AT = new Date("2026-10-01T12:00:00Z");
const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;
const MINUTES_PER_DAY = 1440;
// O `time` do Postgres volta como "HH:MM:SS"; o vocabulário é "HH:MM".
const TIME_LENGTH = 5;

/**
 * O mundo inteiro, uma vez: 4 setores, 3 turnos em cada, 9 itens, 5 destinos e um convite por
 * pessoa (a Ana admin, sem setor; os operadores no ULD), com a configuração inicial da operação concluída
 * (`SETUP_COMPLETED_AT`). Lança se o banco já tem setores.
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
    await setSetupCompletedAt(tx, SETUP_COMPLETED_AT);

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
 * Recria os setores do mundo base que não existem (por nome, sem diferença de caixa), com a cor do vocabulário e um
 * `createdAt` crescente na ordem do vocabulário (o app ordena os setores por criação: todos no mesmo instante
 * empatariam pelo id sorteado). É o que desfaz o `onboarding:vazio`, o único estado que apaga setores: o
 * `seedState` o chama antes de procurá-los, e o `resetVariable` antes de recriar turnos e itens, que dependem deles.
 * Sem nada faltando não escreve nada (os ids dos setores que existem nunca mudam). Os turnos, itens e destinos voltam
 * pelo `restoreBaseCatalog`, e as pessoas pelo `restoreVisualProfiles`.
 */
export async function restoreBaseSectors(db: SeedDb): Promise<void> {
  const { base } = await splitSectors(db);
  const have = new Set(base.map((entry) => entry.name));
  const missing = VISUAL_SECTORS.flatMap((entry, index) =>
    have.has(entry.name)
      ? []
      : [
          {
            name: entry.name,
            color: entry.color,
            createdAt: new Date(SHIFTS_CREATED_AT.getTime() + index * 1000),
          },
        ],
  );
  if (missing.length > 0) await db.insert(sector).values(missing);
}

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
 * Devolve o catálogo do mundo base ao vocabulário, por chave natural (setor + nome, sem diferença de caixa):
 * o que um estado "vazio" apagou volta (turnos e itens de cada setor, na ordem do vocabulário e com o
 * `createdAt` antigo dos turnos; destinos), e o que existe mas foi editado na tela volta ao valor do
 * vocabulário (horário e ordem dos turnos, ordem dos itens, a grafia do nome de turno, item e destino). Só
 * escreve o que difere (o id de quem não precisou mudar nunca muda) e nunca duplica. O `kind`, a `unit` e o
 * `active` voltam no fim do `resetVariable`. Os setores e as pessoas nunca saem: o `seedState` os procura
 * antes de zerar.
 */
async function restoreBaseCatalog(db: SeedDb): Promise<void> {
  const { base } = await splitSectors(db);
  const baseIds = base.map((entry) => entry.id);

  if (baseIds.length > 0) {
    const haveShifts = new Map(
      (
        await db
          .select({
            id: shift.id,
            sectorId: shift.sectorId,
            name: shift.name,
            startsAt: shift.startsAt,
            endsAt: shift.endsAt,
            sortOrder: shift.sortOrder,
          })
          .from(shift)
          .where(inArray(shift.sectorId, baseIds))
      ).map((row) => [`${row.sectorId}|${lowerOf(row.name)}`, row]),
    );
    const missingShifts = [];
    for (const entry of base) {
      for (const [index, turn] of VISUAL_SHIFTS.entries()) {
        const current = haveShifts.get(`${entry.id}|${lowerOf(turn.name)}`);
        if (!current) {
          missingShifts.push({
            sectorId: entry.id,
            name: turn.name,
            startsAt: turn.startsAt,
            endsAt: turn.endsAt,
            sortOrder: index + 1,
            createdAt: SHIFTS_CREATED_AT,
          });
        } else if (
          current.name !== turn.name ||
          current.startsAt.slice(0, TIME_LENGTH) !== turn.startsAt ||
          current.endsAt.slice(0, TIME_LENGTH) !== turn.endsAt ||
          current.sortOrder !== index + 1
        ) {
          await db
            .update(shift)
            .set({
              name: turn.name,
              startsAt: turn.startsAt,
              endsAt: turn.endsAt,
              sortOrder: index + 1,
            })
            .where(eq(shift.id, current.id));
        }
      }
    }
    if (missingShifts.length > 0) await db.insert(shift).values(missingShifts);

    const haveItems = new Map(
      (
        await db
          .select({
            id: item.id,
            sectorId: item.sectorId,
            name: item.name,
            sortOrder: item.sortOrder,
          })
          .from(item)
          .where(inArray(item.sectorId, baseIds))
      ).map((row) => [`${row.sectorId}|${lowerOf(row.name)}`, row]),
    );
    const missingItems = [];
    for (const entry of base) {
      for (const [index, name] of (VISUAL_ITEMS[entry.name] ?? []).entries()) {
        const current = haveItems.get(`${entry.id}|${lowerOf(name)}`);
        if (!current) {
          missingItems.push({
            sectorId: entry.id,
            name,
            unit: "unidade",
            kind: "control" as const,
            sortOrder: index + 1,
          });
        } else if (current.name !== name || current.sortOrder !== index + 1) {
          await db
            .update(item)
            .set({ name, sortOrder: index + 1 })
            .where(eq(item.id, current.id));
        }
      }
    }
    if (missingItems.length > 0) await db.insert(item).values(missingItems);
  }

  const haveDestinations = new Map(
    (
      await db
        .select({ id: destination.id, name: destination.name })
        .from(destination)
    ).map((row) => [lowerOf(row.name), row]),
  );
  const missingDestinations = [];
  for (const name of VISUAL_DESTINATIONS) {
    const current = haveDestinations.get(lowerOf(name));
    if (!current) missingDestinations.push({ name });
    else if (current.name !== name) {
      await db
        .update(destination)
        .set({ name })
        .where(eq(destination.id, current.id));
    }
  }
  if (missingDestinations.length > 0) {
    await db.insert(destination).values(missingDestinations);
  }
}

/**
 * O perfil das quatro pessoas do mundo base de volta ao do vocabulário: nome, papel e setor (a Ana admin sem setor, os
 * operadores no ULD) e o perfil concluído com a combinação de avatar de `personCombo` (única na equipe). Sem isto o
 * app visual levaria todas a /perfil/configurar, e os estados `perfil:*` (que reabrem o perfil da Ana, trocam o papel
 * dela ou dão a outras pessoas a mesma cara) deixariam rastro no estado seguinte. Só mexe nas quatro pessoas, pelo
 * e-mail: nenhuma outra linha de `user` é tocada (as de fora já saíram no `removeExtras`).
 *
 * As combinações saem todas antes de voltar: o índice único olha cada UPDATE, e um estado pode ter deixado uma
 * pessoa com a combinação que outra está prestes a receber. O papel e o setor só voltam se o ULD existe (um
 * operador sem setor quebraria o CHECK do banco).
 */
export async function restoreVisualProfiles(db: SeedDb): Promise<void> {
  const { base } = await splitSectors(db);
  const home = base.find((entry) => entry.name === DEFAULT_SECTOR);
  await db
    .update(user)
    .set({ avatarFace: null, avatarBg: null })
    .where(
      inArray(
        user.email,
        Object.values(VISUAL_PEOPLE).map((person) => person.email),
      ),
    );
  for (const key of VISUAL_PERSON_KEYS) {
    const person = VISUAL_PEOPLE[key];
    const { face, bg } = storedOf(personCombo(key));
    await db
      .update(user)
      .set({
        name: person.name,
        avatarFace: face,
        avatarBg: bg,
        profileCompletedAt: PROFILE_COMPLETED_AT,
        ...(home
          ? {
              role: person.role,
              sectorId: person.role === "admin" ? null : home.id,
            }
          : {}),
      })
      .where(eq(user.email, person.email));
  }
}

/**
 * A parte variável, zerada antes de cada estado: passagens, solicitações e o histórico delas; tudo o que
 * não é do mundo base (passkeys, convites criados por alguém, pessoas fora de `VISUAL_PEOPLE`, setores,
 * turnos, itens e destinos de fora: o que os estados "cheio" das telas de cadastro acrescentam) e, de
 * volta, o que um estado "vazio" apagou do mundo base (turnos, itens e destinos, recriados por nome) e o que foi editado na tela (horário e ordem dos turnos, ordem dos itens, nome de turno, item e destino) com o valor do vocabulário;
 * todos os turnos ativos e com o `createdAt` do mundo base (os estados o mexem para limitar os pares da
 * fonte e o próximo não pode herdar); todos os setores e itens ativos (`sem-itens` e `resumo-inativo`
 * da Passagem de turno os desligam); todas as pessoas ativas; todos os destinos ativos (`solicitacoes:varias` e `:poucas`
 * desativam o Box 7); os itens de volta a `control` em `unidade`; os convites pendentes cancelados (o primeiro acesso exige zero pendentes);
 * o perfil das quatro pessoas (nome, papel, setor, avatar único e perfil concluído: `restoreVisualProfiles`) e a
 * configuração inicial da operação concluída (`SETUP_COMPLETED_AT`: só os estados `onboarding:*` a reabrem).
 * Os setores e as quatro pessoas do mundo base só saem no `onboarding:vazio`, e aí o `restoreBaseSectors` os recria
 * (com id novo, como o turno, o item e o destino recriados); em qualquer outro estado os ids deles ficam.
 */
export async function resetVariable(db: SeedDb): Promise<void> {
  await db.delete(requestComment);
  await db.delete(requestStatusEvent);
  await db.delete(requestItem);
  await db.delete(request);
  await db.delete(handoverCorrection);
  await db.delete(handoverItem);
  await db.delete(handover);
  await restoreBaseSectors(db);
  await removeExtras(db);
  await restoreBaseCatalog(db);
  await db.update(shift).set({ active: true, createdAt: SHIFTS_CREATED_AT });
  await db.update(sector).set({ active: true });
  await db.update(destination).set({ active: true });
  await db.update(user).set({ deactivatedAt: null });
  await restoreVisualProfiles(db);
  await db.update(item).set({ kind: "control", unit: "unidade", active: true });
  await db
    .update(invite)
    .set({ cancelledAt: new Date() })
    .where(and(isNull(invite.usedAt), isNull(invite.cancelledAt)));
  await setSetupCompletedAt(db, SETUP_COMPLETED_AT);
}

/** Id do setor pelo nome, ou `null` se ele não existe. */
export async function findSectorId(
  db: SeedDb,
  name: string,
): Promise<string | null> {
  const [row] = await db
    .select({ id: sector.id })
    .from(sector)
    .where(eq(sector.name, name));
  return row?.id ?? null;
}

/** Id do setor pelo nome; lança "setor <nome> não existe". */
export async function sectorIdByName(
  db: SeedDb,
  name: string,
): Promise<string> {
  const id = await findSectorId(db, name);
  if (!id) throw new Error(`setor ${name} não existe`);
  return id;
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
