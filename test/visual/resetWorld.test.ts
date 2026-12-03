import type { PGlite } from "@electric-sql/pglite";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { passkey, session, user } from "@/db/schema/auth";
import { destination, item, shift } from "@/db/schema/catalog";
import { invite } from "@/db/schema/invites";
import { sector } from "@/db/schema/sectors";

import { seedState } from "../../scripts/visual/seed/states/index";
import {
  resetVariable,
  sectorIdByName,
  userIdByEmail,
  type WorldFile,
} from "../../scripts/visual/seed/world";
import {
  VISUAL_DESTINATIONS,
  VISUAL_PEOPLE,
} from "../../scripts/visual/vocabulary.mjs";
import { createTestDb, resetDb, type TestDb } from "../db";
import {
  insertDestination,
  insertInvite,
  insertItem,
  insertSector,
  insertSession,
  insertShift,
  insertUser,
} from "../fixtures";
import { NOW, setupWorld, worldSnapshot } from "./cadastrosWorld";

// O `resetVariable` por inteiro: apaga o que não é do mundo base e recria o que um estado "vazio" apagou,
// por nome. A regra dos estados de cadastro (nenhum deixa nada para o próximo) mora aqui.

let client: PGlite;
let db: TestDb;
let world: WorldFile;

beforeAll(async () => {
  ({ client, db } = await createTestDb());
});

afterAll(async () => {
  await client.close();
});

beforeEach(async () => {
  await resetDb(client);
  world = await setupWorld(db);
});

// O mundo base depois de um reset: o reset cancela os convites que ninguém usou (o primeiro acesso exige zero pendentes),
// então o retrato de comparação sai depois dele.
async function baseline() {
  await resetVariable(db);
  return worldSnapshot(db);
}

async function addPasskey(userId: string, id: string): Promise<void> {
  await db.insert(passkey).values({
    id,
    name: "Chave de teste",
    publicKey: `chave-publica-${id}`,
    userId,
    credentialID: `credencial-${id}`,
    counter: 0,
    deviceType: "singleDevice",
    backedUp: false,
  });
}

/** Tudo o que um "cheio" acrescenta, montado à mão: setor de fora com gente, convite, turno, item e destino. */
async function addExtras(): Promise<{ extraSectorId: string }> {
  const ana = await userIdByEmail(db, VISUAL_PEOPLE.ana.email);
  const extra = await insertSector(db, "Setor de Fora", { color: "pink" });
  await insertShift(db, { sectorId: extra.id, name: "Turno de Fora" });
  await insertItem(db, { sectorId: extra.id, name: "Item de Fora" });
  const baseSector = world.sectors.Carga;
  if (!baseSector) throw new Error("teste: o Carga não existe");
  await insertShift(db, { sectorId: baseSector, name: "Turno Extra" });
  await insertItem(db, { sectorId: baseSector, name: "Item Extra" });
  await insertDestination(db, { name: "Destino de Fora" });
  const operator = await insertUser(db, {
    role: "operator",
    sectorId: extra.id,
    name: "Pessoa de Fora",
    email: "fora@example.com",
  });
  await insertSession(db, { userId: operator.id });
  await addPasskey(operator.id, "passkey-fora");
  await addPasskey(ana, "passkey-ana");
  await insertInvite(db, {
    role: "operator",
    sectorId: extra.id,
    inviteeLabel: "Convite de Fora",
    invitedBy: ana,
  });
  await insertInvite(db, {
    role: "admin",
    inviteeLabel: "Convite do Admin",
    invitedBy: ana,
  });
  return { extraSectorId: extra.id };
}

describe("resetVariable — o que não é do mundo base sai", () => {
  it("apaga setor, turno, item, destino, pessoa, sessão, passkey e convite de fora e deixa o mundo como estava", async () => {
    const before = await baseline();
    await addExtras();
    expect(await worldSnapshot(db)).not.toEqual(before);

    await resetVariable(db);

    expect(await worldSnapshot(db)).toEqual(before);
    expect(await db.$count(sector)).toBe(4);
    expect(await db.$count(shift)).toBe(12);
    expect(await db.$count(item)).toBe(9);
    expect(await db.$count(destination)).toBe(VISUAL_DESTINATIONS.length);
    expect(await db.$count(user)).toBe(4);
    expect(await db.$count(session)).toBe(0);
    expect(await db.$count(passkey)).toBe(0);
    expect(await db.$count(invite)).toBe(4);
  });

  it("os setores e as pessoas do mundo base mantêm o id (o seedState os procura antes de zerar)", async () => {
    const ids = {
      uld: await sectorIdByName(db, "ULD"),
      ana: await userIdByEmail(db, VISUAL_PEOPLE.ana.email),
      bruno: await userIdByEmail(db, VISUAL_PEOPLE.bruno.email),
    };
    await addExtras();
    await resetVariable(db);
    expect(await sectorIdByName(db, "ULD")).toBe(ids.uld);
    expect(await userIdByEmail(db, VISUAL_PEOPLE.ana.email)).toBe(ids.ana);
    expect(await userIdByEmail(db, VISUAL_PEOPLE.bruno.email)).toBe(ids.bruno);
  });

  it("turno, item e destino do mundo base que existem continuam com o mesmo id", async () => {
    const shiftIds = (await db.select({ id: shift.id }).from(shift)).map(
      (row) => row.id,
    );
    const itemIds = (await db.select({ id: item.id }).from(item)).map(
      (row) => row.id,
    );
    const destinationIds = (
      await db.select({ id: destination.id }).from(destination)
    ).map((row) => row.id);
    await addExtras();
    await resetVariable(db);
    const after = async () => ({
      shifts: (await db.select({ id: shift.id }).from(shift)).map((r) => r.id),
      items: (await db.select({ id: item.id }).from(item)).map((r) => r.id),
      destinations: (
        await db.select({ id: destination.id }).from(destination)
      ).map((r) => r.id),
    });
    const now = await after();
    expect(now.shifts.sort()).toEqual([...shiftIds].sort());
    expect(now.items.sort()).toEqual([...itemIds].sort());
    expect(now.destinations.sort()).toEqual([...destinationIds].sort());
  });

  it("os convites do mundo base ficam; os criados por alguém (Ana) e os de setor de fora saem", async () => {
    const baseHashes = (
      await db.select({ hash: invite.tokenHash }).from(invite)
    ).map((row) => row.hash);
    const { extraSectorId } = await addExtras();
    // Um convite sem autor num setor de fora (a CLI `admin:invite` não tem `invited_by`) também sai.
    await insertInvite(db, {
      role: "operator",
      sectorId: extraSectorId,
      inviteeLabel: "Sem autor",
    });
    await resetVariable(db);
    const after = (
      await db.select({ hash: invite.tokenHash }).from(invite)
    ).map((row) => row.hash);
    expect(after.sort()).toEqual([...baseHashes].sort());
  });

  it("uma pessoa do mundo base que ficou num setor de fora volta para o ULD e o setor de fora sai", async () => {
    const extra = await insertSector(db, "Setor Criado na Tela", {
      color: "green",
    });
    await db
      .update(user)
      .set({ sectorId: extra.id })
      .where(eq(user.email, VISUAL_PEOPLE.bruno.email));

    await resetVariable(db);

    const [bruno] = await db
      .select({ sectorId: user.sectorId })
      .from(user)
      .where(eq(user.email, VISUAL_PEOPLE.bruno.email));
    expect(bruno?.sectorId).toBe(world.sectors.ULD);
    expect(await db.$count(sector, eq(sector.id, extra.id))).toBe(0);
  });

  it("o nome conta sem diferença de caixa: um destino do mundo escrito em maiúsculas é o mesmo (nada duplica) e volta à grafia do vocabulário", async () => {
    const [name = ""] = VISUAL_DESTINATIONS;
    await db
      .update(destination)
      .set({ name: name.toUpperCase() })
      .where(eq(destination.name, name));

    await resetVariable(db);

    expect(await db.$count(destination)).toBe(VISUAL_DESTINATIONS.length);
    expect(await db.$count(destination, eq(destination.name, name))).toBe(1);
  });
});

describe("resetVariable — o que um estado vazio apagou volta", () => {
  it("recria todos os turnos, itens e destinos do mundo base, por nome, e roda duas vezes sem duplicar", async () => {
    const before = await baseline();
    await db.delete(shift);
    await db.delete(item);
    await db.delete(destination);
    expect(await db.$count(shift)).toBe(0);

    await resetVariable(db);
    expect(await worldSnapshot(db)).toEqual(before);

    await resetVariable(db);
    expect(await worldSnapshot(db)).toEqual(before);
  });

  it("recria só o que falta: um turno e um item apagados voltam e os outros mantêm o id", async () => {
    const [firstShift] = await db
      .select({ id: shift.id })
      .from(shift)
      .where(eq(shift.name, "Turno 2"))
      .limit(1);
    const keptItems = await db.select({ id: item.id }).from(item);
    await db.delete(shift).where(eq(shift.name, "Turno 2"));
    await db.delete(destination).where(eq(destination.name, "Box 7"));

    await resetVariable(db);

    expect(await db.$count(shift, eq(shift.name, "Turno 2"))).toBe(4);
    expect(await db.$count(shift)).toBe(12);
    expect(await db.$count(destination)).toBe(VISUAL_DESTINATIONS.length);
    expect((await db.select({ id: item.id }).from(item)).length).toBe(
      keptItems.length,
    );
    const ids = (await db.select({ id: shift.id }).from(shift)).map(
      (row) => row.id,
    );
    expect(ids).not.toContain(firstShift?.id);
  });

  it("o turno recriado nasce ativo, na ordem do vocabulário e com o createdAt antigo do mundo", async () => {
    const before = await baseline();
    await db.delete(shift);
    await resetVariable(db);
    const after = await worldSnapshot(db);
    expect(after.shifts).toEqual(before.shifts);
  });
});

describe("resetVariable — o que foi editado na tela volta ao vocabulário", () => {
  const idsOf = async () => ({
    shifts: (await db.select({ id: shift.id }).from(shift))
      .map((r) => r.id)
      .sort(),
    items: (await db.select({ id: item.id }).from(item))
      .map((r) => r.id)
      .sort(),
    destinations: (await db.select({ id: destination.id }).from(destination))
      .map((r) => r.id)
      .sort(),
  });

  it("horário, ordem e grafia do nome voltam depois de um estado qualquer, sem duplicar e sem trocar o id", async () => {
    const before = await baseline();
    const ids = await idsOf();
    // O que a Ana pode fazer nas telas de Turnos, Itens e Destinos: horário e nome do turno, a ordem do item
    // (os botões de mover) e a caixa do nome do destino.
    await db
      .update(shift)
      .set({
        startsAt: "07:30",
        endsAt: "15:30",
        sortOrder: 9,
        name: "TURNO 1",
      })
      .where(
        and(
          eq(shift.sectorId, world.sectors.ULD ?? ""),
          eq(shift.name, "Turno 1"),
        ),
      );
    await db
      .update(item)
      .set({ sortOrder: 7 })
      .where(
        and(
          eq(item.sectorId, world.sectors.ULD ?? ""),
          eq(item.name, "Stretch"),
        ),
      );
    await db
      .update(destination)
      .set({ name: "doca norte" })
      .where(eq(destination.name, "Doca Norte"));
    expect(await worldSnapshot(db)).not.toEqual(before);

    await seedState(db, "inicio:primeiro", { now: NOW });

    const after = await worldSnapshot(db);
    expect(after.shifts).toEqual(before.shifts);
    expect(after.items).toEqual(before.items);
    expect(after.destinations).toEqual(before.destinations);
    expect(await idsOf()).toEqual(ids);
    expect(await db.$count(shift)).toBe(12);
    expect(await db.$count(item)).toBe(9);
    expect(await db.$count(destination)).toBe(VISUAL_DESTINATIONS.length);
  });

  it("um turno editado e um item apagado no mesmo reset: o editado volta e o apagado é recriado", async () => {
    const before = await baseline();
    await db
      .update(shift)
      .set({ endsAt: "13:00" })
      .where(
        and(
          eq(shift.sectorId, world.sectors.Carga ?? ""),
          eq(shift.name, "Turno 2"),
        ),
      );
    await db.delete(item).where(eq(item.name, "Cone"));

    await resetVariable(db);

    expect(await worldSnapshot(db)).toEqual(before);
  });
});
