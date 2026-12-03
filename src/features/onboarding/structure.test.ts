import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { user } from "@/db/schema/auth";
import { destination, item, shift } from "@/db/schema/catalog";
import { invite } from "@/db/schema/invites";
import { sector } from "@/db/schema/sectors";

import { createTestDb, resetDb, type TestDb } from "../../../test/db";
import {
  deactivateSector,
  insertDestination,
  insertHandover,
  insertHandoverItem,
  insertInvite,
  insertItem,
  insertRequest,
  insertRequestItem,
  insertSector,
  insertShift,
  insertUser,
  setSetupCompletedAt,
} from "../../../test/fixtures";
import {
  copyItems,
  copyShifts,
  deleteDestination,
  deleteItem,
  deleteSector,
  deleteShift,
} from "./structure";

const NOW = new Date("2026-12-03T12:00:00.000Z");
const DAY_MS = 24 * 60 * 60 * 1000;
const UNKNOWN_ID = "00000000-0000-4000-8000-0000000000ff";
const DONE = new Date("2026-12-01T10:00:00.000Z");

let client: PGlite;
let db: TestDb;

beforeAll(async () => {
  ({ client, db } = await createTestDb());
});

afterAll(async () => {
  await client.close();
});

// Cada teste parte de um banco vazio com a configuração em andamento (linha com a data nula).
beforeEach(async () => {
  await resetDb(client);
  await setSetupCompletedAt(db, null);
});

async function shiftsOf(sectorId: string) {
  return db
    .select({
      name: shift.name,
      startsAt: shift.startsAt,
      endsAt: shift.endsAt,
      sortOrder: shift.sortOrder,
      active: shift.active,
    })
    .from(shift)
    .where(eq(shift.sectorId, sectorId))
    .orderBy(shift.sortOrder);
}

async function itemsOf(sectorId: string) {
  return db
    .select({
      name: item.name,
      unit: item.unit,
      kind: item.kind,
      sortOrder: item.sortOrder,
      active: item.active,
    })
    .from(item)
    .where(eq(item.sectorId, sectorId))
    .orderBy(item.sortOrder);
}

async function counts() {
  const [sectors, shifts, items, destinations, invites] = await Promise.all([
    db.select({ id: sector.id }).from(sector),
    db.select({ id: shift.id }).from(shift),
    db.select({ id: item.id }).from(item),
    db.select({ id: destination.id }).from(destination),
    db.select({ id: invite.id }).from(invite),
  ]);
  return {
    sectors: sectors.length,
    shifts: shifts.length,
    items: items.length,
    destinations: destinations.length,
    invites: invites.length,
  };
}

describe("deleteShift", () => {
  it("exclui de verdade o turno pedido e deixa os outros", async () => {
    const uld = await insertSector(db, "ULD");
    const first = await insertShift(db, { sectorId: uld.id, name: "Turno 1" });
    const second = await insertShift(db, { sectorId: uld.id, name: "Turno 2" });

    expect(await deleteShift(db, { id: first.id })).toEqual({ ok: true });

    const rows = await db.select().from(shift);
    expect(rows.map((row) => row.id)).toEqual([second.id]);
  });

  it("id que não existe (ou já excluído, num clique duplo): NOT_FOUND, nada muda", async () => {
    const uld = await insertSector(db, "ULD");
    const created = await insertShift(db, { sectorId: uld.id });
    await deleteShift(db, { id: created.id });

    expect(await deleteShift(db, { id: created.id })).toMatchObject({
      ok: false,
      code: "NOT_FOUND",
    });
    expect(await deleteShift(db, { id: UNKNOWN_ID })).toMatchObject({
      ok: false,
      code: "NOT_FOUND",
    });
  });

  it("depois de concluída a configuração recusa (SETUP_COMPLETED) e o turno fica", async () => {
    const uld = await insertSector(db, "ULD");
    const created = await insertShift(db, { sectorId: uld.id });
    await setSetupCompletedAt(db, DONE);

    const result = await deleteShift(db, { id: created.id });

    expect(result).toMatchObject({ ok: false, code: "SETUP_COMPLETED" });
    expect((await counts()).shifts).toBe(1);
  });

  it("turno que uma passagem já usa: IN_USE (chave estrangeira), e o turno fica", async () => {
    const uld = await insertSector(db, "ULD");
    const created = await insertShift(db, { sectorId: uld.id });
    await insertHandover(db, { sectorId: uld.id, shiftId: created.id });

    const result = await deleteShift(db, { id: created.id });

    expect(result).toMatchObject({ ok: false, code: "IN_USE" });
    expect((await counts()).shifts).toBe(1);
  });

  it("com a linha da configuração ausente (banco dos testes) vale como em andamento e a recria", async () => {
    await resetDb(client);
    const uld = await insertSector(db, "ULD");
    const created = await insertShift(db, { sectorId: uld.id });

    expect(await deleteShift(db, { id: created.id })).toEqual({ ok: true });
    expect(await db.select().from(shift)).toHaveLength(0);
  });
});

describe("deleteItem", () => {
  it("exclui o item pedido e deixa os outros", async () => {
    const uld = await insertSector(db, "ULD");
    const first = await insertItem(db, { sectorId: uld.id, name: "Rede" });
    const second = await insertItem(db, { sectorId: uld.id, name: "Fita" });

    expect(await deleteItem(db, { id: first.id })).toEqual({ ok: true });

    const rows = await db.select().from(item);
    expect(rows.map((row) => row.id)).toEqual([second.id]);
  });

  it("não encontrado: NOT_FOUND; concluída: SETUP_COMPLETED", async () => {
    const uld = await insertSector(db, "ULD");
    const created = await insertItem(db, { sectorId: uld.id });

    expect(await deleteItem(db, { id: UNKNOWN_ID })).toMatchObject({
      ok: false,
      code: "NOT_FOUND",
    });
    await setSetupCompletedAt(db, DONE);
    expect(await deleteItem(db, { id: created.id })).toMatchObject({
      ok: false,
      code: "SETUP_COMPLETED",
    });
    expect((await counts()).items).toBe(1);
  });

  it("item já contado numa passagem: IN_USE, e o item fica", async () => {
    const uld = await insertSector(db, "ULD");
    const turno = await insertShift(db, { sectorId: uld.id });
    const created = await insertItem(db, { sectorId: uld.id });
    const handover = await insertHandover(db, {
      sectorId: uld.id,
      shiftId: turno.id,
    });
    await insertHandoverItem(db, {
      handoverId: handover.id,
      itemId: created.id,
    });

    expect(await deleteItem(db, { id: created.id })).toMatchObject({
      ok: false,
      code: "IN_USE",
    });
    expect((await counts()).items).toBe(1);
  });

  it("item pedido numa solicitação: IN_USE", async () => {
    const uld = await insertSector(db, "ULD");
    const created = await insertItem(db, { sectorId: uld.id });
    const admin = await insertUser(db, { role: "admin", sectorId: null });
    const requested = await insertRequest(db, {
      sectorId: uld.id,
      createdBy: admin.id,
    });
    await insertRequestItem(db, {
      requestId: requested.id,
      itemId: created.id,
    });

    expect(await deleteItem(db, { id: created.id })).toMatchObject({
      ok: false,
      code: "IN_USE",
    });
  });
});

describe("deleteDestination", () => {
  it("exclui o destino pedido e deixa os outros", async () => {
    const first = await insertDestination(db, { name: "Almoxarifado" });
    const second = await insertDestination(db, { name: "Manutenção" });

    expect(await deleteDestination(db, { id: first.id })).toEqual({
      ok: true,
    });

    const rows = await db.select().from(destination);
    expect(rows.map((row) => row.id)).toEqual([second.id]);
  });

  it("não encontrado: NOT_FOUND; concluída: SETUP_COMPLETED", async () => {
    const created = await insertDestination(db);

    expect(await deleteDestination(db, { id: UNKNOWN_ID })).toMatchObject({
      ok: false,
      code: "NOT_FOUND",
    });
    await setSetupCompletedAt(db, DONE);
    expect(await deleteDestination(db, { id: created.id })).toMatchObject({
      ok: false,
      code: "SETUP_COMPLETED",
    });
    expect((await counts()).destinations).toBe(1);
  });

  it("destino que uma solicitação já usa: IN_USE, e o destino fica", async () => {
    const uld = await insertSector(db, "ULD");
    const created = await insertDestination(db);
    const admin = await insertUser(db, { role: "admin", sectorId: null });
    await insertRequest(db, {
      sectorId: uld.id,
      createdBy: admin.id,
      destinationId: created.id,
    });

    expect(await deleteDestination(db, { id: created.id })).toMatchObject({
      ok: false,
      code: "IN_USE",
    });
    expect((await counts()).destinations).toBe(1);
  });
});

describe("deleteSector", () => {
  it("leva os turnos e os itens do setor junto, e só os dele", async () => {
    const uld = await insertSector(db, "ULD");
    const carga = await insertSector(db, "Carga");
    await insertShift(db, { sectorId: uld.id, name: "Turno 1" });
    await insertShift(db, { sectorId: uld.id, name: "Turno 2" });
    await insertShift(db, { sectorId: uld.id, name: "Inativo", active: false });
    await insertItem(db, { sectorId: uld.id, name: "Rede" });
    await insertItem(db, { sectorId: uld.id, name: "Fita", active: false });
    await insertShift(db, { sectorId: carga.id, name: "Turno 1" });
    await insertItem(db, { sectorId: carga.id, name: "Rede" });

    expect(await deleteSector(db, { id: uld.id }, NOW)).toEqual({ ok: true });

    expect(await counts()).toMatchObject({
      sectors: 1,
      shifts: 1,
      items: 1,
    });
    const [left] = await db.select().from(sector);
    expect(left?.id).toBe(carga.id);
    expect(await shiftsOf(carga.id)).toHaveLength(1);
    expect(await itemsOf(carga.id)).toHaveLength(1);
  });

  it("setor sem nada dentro também sai", async () => {
    const uld = await insertSector(db, "ULD");

    expect(await deleteSector(db, { id: uld.id }, NOW)).toEqual({ ok: true });
    expect((await counts()).sectors).toBe(0);
  });

  it("depois de excluído, o nome volta a ficar livre", async () => {
    const uld = await insertSector(db, "ULD");
    await deleteSector(db, { id: uld.id }, NOW);

    await expect(insertSector(db, "ULD")).resolves.toBeTruthy();
  });

  it("não encontrado: NOT_FOUND; concluída: SETUP_COMPLETED e nada sai", async () => {
    const uld = await insertSector(db, "ULD");
    await insertShift(db, { sectorId: uld.id });
    await insertItem(db, { sectorId: uld.id });

    expect(await deleteSector(db, { id: UNKNOWN_ID }, NOW)).toMatchObject({
      ok: false,
      code: "NOT_FOUND",
    });
    await setSetupCompletedAt(db, DONE);
    expect(await deleteSector(db, { id: uld.id }, NOW)).toMatchObject({
      ok: false,
      code: "SETUP_COMPLETED",
    });
    expect(await counts()).toMatchObject({ sectors: 1, shifts: 1, items: 1 });
  });

  it("operador ativo no setor: SECTOR_IN_USE com a mensagem de desativar, e nada sai", async () => {
    const uld = await insertSector(db, "ULD");
    await insertShift(db, { sectorId: uld.id });
    await insertUser(db, { role: "operator", sectorId: uld.id });

    const result = await deleteSector(db, { id: uld.id }, NOW);

    expect(result).toEqual({
      ok: false,
      code: "SECTOR_IN_USE",
      message: "Este setor tem 1 pessoa ativa. Mova ou desative antes.",
    });
    expect(await counts()).toMatchObject({ sectors: 1, shifts: 1 });
  });

  it("convite pendente do setor: SECTOR_IN_USE, e o convite fica", async () => {
    const uld = await insertSector(db, "ULD");
    await insertInvite(db, { role: "operator", sectorId: uld.id, now: NOW });

    const result = await deleteSector(db, { id: uld.id }, NOW);

    expect(result).toEqual({
      ok: false,
      code: "SECTOR_IN_USE",
      message: "Este setor tem 1 convite pendente. Cancele antes.",
    });
    expect(await counts()).toMatchObject({ sectors: 1, invites: 1 });
  });

  it("pessoa e convite juntos: a mensagem diz os dois", async () => {
    const uld = await insertSector(db, "ULD");
    await insertUser(db, { role: "operator", sectorId: uld.id });
    await insertUser(db, { role: "operator", sectorId: uld.id });
    await insertInvite(db, { role: "operator", sectorId: uld.id, now: NOW });

    const result = await deleteSector(db, { id: uld.id }, NOW);

    expect(result).toMatchObject({
      ok: false,
      code: "SECTOR_IN_USE",
      message:
        "Este setor tem 2 pessoas ativas e 1 convite pendente. Mova, desative ou cancele antes.",
    });
  });

  it("convite que já não vale (cancelado ou vencido) não segura o setor: sai junto, sem deixar o convite órfão", async () => {
    const uld = await insertSector(db, "ULD");
    const other = await insertSector(db, "Carga");
    await insertInvite(db, {
      role: "operator",
      sectorId: uld.id,
      now: NOW,
      cancelledAt: new Date(NOW.getTime() - DAY_MS),
    });
    await insertInvite(db, {
      role: "operator",
      sectorId: uld.id,
      now: NOW,
      expiresAt: new Date(NOW.getTime() - DAY_MS),
    });
    await insertInvite(db, { role: "operator", sectorId: other.id, now: NOW });
    await insertInvite(db, { role: "admin", now: NOW });

    expect(await deleteSector(db, { id: uld.id }, NOW)).toEqual({ ok: true });

    // Ficam o pendente de outro setor e o do administrador (sem setor).
    expect((await counts()).invites).toBe(2);
    expect((await counts()).sectors).toBe(1);
  });

  it("depois de cancelar o convite pendente o setor passa a poder ser excluído", async () => {
    const uld = await insertSector(db, "ULD");
    const created = await insertInvite(db, {
      role: "operator",
      sectorId: uld.id,
      now: NOW,
    });
    expect(await deleteSector(db, { id: uld.id }, NOW)).toMatchObject({
      ok: false,
      code: "SECTOR_IN_USE",
    });

    await db
      .update(invite)
      .set({ cancelledAt: NOW })
      .where(eq(invite.id, created.id));

    expect(await deleteSector(db, { id: uld.id }, NOW)).toEqual({ ok: true });
  });

  it("pessoa desativada no setor ainda o referencia: IN_USE, e NADA foi excluído (a transação desfaz turnos e itens)", async () => {
    const uld = await insertSector(db, "ULD");
    await insertShift(db, { sectorId: uld.id, name: "Turno 1" });
    await insertShift(db, { sectorId: uld.id, name: "Turno 2" });
    await insertItem(db, { sectorId: uld.id });
    await insertUser(db, {
      role: "operator",
      sectorId: uld.id,
      deactivatedAt: NOW,
    });

    const result = await deleteSector(db, { id: uld.id }, NOW);

    expect(result).toMatchObject({ ok: false, code: "IN_USE" });
    expect(await counts()).toMatchObject({
      sectors: 1,
      shifts: 2,
      items: 1,
    });
  });

  it("passagem no setor: IN_USE e a transação desfaz tudo (turnos, itens e convites cancelados continuam)", async () => {
    const uld = await insertSector(db, "ULD");
    const turno = await insertShift(db, { sectorId: uld.id });
    await insertItem(db, { sectorId: uld.id });
    await insertHandover(db, { sectorId: uld.id, shiftId: turno.id });
    await insertInvite(db, {
      role: "operator",
      sectorId: uld.id,
      now: NOW,
      cancelledAt: NOW,
    });

    const result = await deleteSector(db, { id: uld.id }, NOW);

    expect(result).toMatchObject({ ok: false, code: "IN_USE" });
    expect(await counts()).toMatchObject({
      sectors: 1,
      shifts: 1,
      items: 1,
      invites: 1,
    });
  });

  it("setor inativo também pode ser excluído", async () => {
    const uld = await insertSector(db, "ULD");
    await deactivateSector(db, uld.id);

    expect(await deleteSector(db, { id: uld.id }, NOW)).toEqual({ ok: true });
  });

  it("a pessoa que excluiu é um administrador (o domínio não olha quem): o usuário dela não some", async () => {
    const admin = await insertUser(db, { role: "admin", sectorId: null });
    const uld = await insertSector(db, "ULD");

    await deleteSector(db, { id: uld.id }, NOW);

    const rows = await db.select({ id: user.id }).from(user);
    expect(rows.map((row) => row.id)).toEqual([admin.id]);
  });
});

describe("copyShifts", () => {
  async function pair() {
    const uld = await insertSector(db, "ULD");
    const carga = await insertSector(db, "Carga");
    return { uld, carga };
  }

  it("copia nome, início e fim, na ordem da lista, e devolve quantos; a origem não muda", async () => {
    const { uld, carga } = await pair();
    await insertShift(db, {
      sectorId: uld.id,
      name: "Manhã",
      startsAt: "06:00",
      endsAt: "14:00",
    });
    await insertShift(db, {
      sectorId: uld.id,
      name: "Tarde",
      startsAt: "14:00",
      endsAt: "22:00",
    });
    await insertShift(db, {
      sectorId: uld.id,
      name: "Noite",
      startsAt: "22:00",
      endsAt: "06:00",
    });
    const before = await shiftsOf(uld.id);

    const result = await copyShifts(db, {
      fromSectorId: uld.id,
      toSectorId: carga.id,
    });

    expect(result).toEqual({ ok: true, count: 3 });
    expect(await shiftsOf(uld.id)).toEqual(before);
    expect(await shiftsOf(carga.id)).toEqual([
      {
        name: "Manhã",
        startsAt: "06:00:00",
        endsAt: "14:00:00",
        sortOrder: 1,
        active: true,
      },
      {
        name: "Tarde",
        startsAt: "14:00:00",
        endsAt: "22:00:00",
        sortOrder: 2,
        active: true,
      },
      // O turno que passa da meia-noite continua passando.
      {
        name: "Noite",
        startsAt: "22:00:00",
        endsAt: "06:00:00",
        sortOrder: 3,
        active: true,
      },
    ]);
  });

  it("a ordem de cópia segue a ordem da lista da origem (sort_order), não a da criação", async () => {
    const { uld, carga } = await pair();
    await insertShift(db, { sectorId: uld.id, name: "B", sortOrder: 2 });
    await insertShift(db, { sectorId: uld.id, name: "A", sortOrder: 1 });
    await insertShift(db, { sectorId: uld.id, name: "C", sortOrder: 7 });

    await copyShifts(db, { fromSectorId: uld.id, toSectorId: carga.id });

    expect((await shiftsOf(carga.id)).map((row) => row.name)).toEqual([
      "A",
      "B",
      "C",
    ]);
  });

  it("só os turnos ativos da origem são copiados", async () => {
    const { uld, carga } = await pair();
    await insertShift(db, { sectorId: uld.id, name: "Ativo" });
    await insertShift(db, { sectorId: uld.id, name: "Inativo", active: false });

    const result = await copyShifts(db, {
      fromSectorId: uld.id,
      toSectorId: carga.id,
    });

    expect(result).toEqual({ ok: true, count: 1 });
    expect((await shiftsOf(carga.id)).map((row) => row.name)).toEqual([
      "Ativo",
    ]);
  });

  it("o destino é independente da origem: depois da cópia, excluir um turno de um lado não mexe no outro", async () => {
    const { uld, carga } = await pair();
    const created = await insertShift(db, { sectorId: uld.id, name: "Manhã" });
    await copyShifts(db, { fromSectorId: uld.id, toSectorId: carga.id });

    await deleteShift(db, { id: created.id });

    expect(await shiftsOf(uld.id)).toHaveLength(0);
    expect(await shiftsOf(carga.id)).toHaveLength(1);
  });

  it("muitos turnos: copia todos, com a ordem 1..N", async () => {
    const { uld, carga } = await pair();
    await db.insert(shift).values(
      Array.from({ length: 60 }, (_, i) => ({
        sectorId: uld.id,
        name: `Turno ${i + 1}`,
        startsAt: "06:00",
        endsAt: "07:00",
        sortOrder: i + 1,
      })),
    );

    const result = await copyShifts(db, {
      fromSectorId: uld.id,
      toSectorId: carga.id,
    });

    expect(result).toEqual({ ok: true, count: 60 });
    const copied = await shiftsOf(carga.id);
    expect(copied.map((row) => row.sortOrder)).toEqual(
      Array.from({ length: 60 }, (_, i) => i + 1),
    );
  });

  it("o destino já tem turno (de qualquer estado): COPY_UNAVAILABLE, nada é copiado", async () => {
    const { uld, carga } = await pair();
    await insertShift(db, { sectorId: uld.id, name: "Manhã" });
    await insertShift(db, {
      sectorId: carga.id,
      name: "Só inativo",
      active: false,
    });

    const result = await copyShifts(db, {
      fromSectorId: uld.id,
      toSectorId: carga.id,
    });

    expect(result).toEqual({
      ok: false,
      code: "COPY_UNAVAILABLE",
      message: "Carga já tem turnos. A cópia só vale para um setor sem turnos.",
    });
    expect(await shiftsOf(carga.id)).toHaveLength(1);
  });

  it("copiar de novo para o mesmo destino (clique duplo, duas abas): COPY_UNAVAILABLE, sem duplicar", async () => {
    const { uld, carga } = await pair();
    await insertShift(db, { sectorId: uld.id, name: "Manhã" });
    await insertShift(db, { sectorId: uld.id, name: "Tarde" });

    expect(
      await copyShifts(db, { fromSectorId: uld.id, toSectorId: carga.id }),
    ).toEqual({ ok: true, count: 2 });
    expect(
      await copyShifts(db, { fromSectorId: uld.id, toSectorId: carga.id }),
    ).toMatchObject({ ok: false, code: "COPY_UNAVAILABLE" });
    expect(await shiftsOf(carga.id)).toHaveLength(2);
  });

  it("origem sem turno: COPY_UNAVAILABLE com o nome da origem; só inativos também não têm o que copiar", async () => {
    const { uld, carga } = await pair();

    expect(
      await copyShifts(db, { fromSectorId: uld.id, toSectorId: carga.id }),
    ).toEqual({
      ok: false,
      code: "COPY_UNAVAILABLE",
      message: "ULD não tem turnos para copiar.",
    });

    await insertShift(db, { sectorId: uld.id, active: false });
    expect(
      await copyShifts(db, { fromSectorId: uld.id, toSectorId: carga.id }),
    ).toMatchObject({ ok: false, code: "COPY_UNAVAILABLE" });
    expect(await shiftsOf(carga.id)).toHaveLength(0);
  });

  it("o mesmo setor como origem e destino: INVALID_INPUT, nada muda", async () => {
    const { uld } = await pair();
    await insertShift(db, { sectorId: uld.id });

    const result = await copyShifts(db, {
      fromSectorId: uld.id,
      toSectorId: uld.id,
    });

    expect(result).toMatchObject({
      ok: false,
      code: "INVALID_INPUT",
      message: "Escolha outro setor para copiar.",
    });
    expect(await shiftsOf(uld.id)).toHaveLength(1);
  });

  it("setor que não existe, de um lado ou do outro: NOT_FOUND", async () => {
    const { uld } = await pair();
    await insertShift(db, { sectorId: uld.id });

    expect(
      await copyShifts(db, { fromSectorId: UNKNOWN_ID, toSectorId: uld.id }),
    ).toMatchObject({ ok: false, code: "NOT_FOUND" });
    expect(
      await copyShifts(db, { fromSectorId: uld.id, toSectorId: UNKNOWN_ID }),
    ).toMatchObject({ ok: false, code: "NOT_FOUND" });
  });

  it("setor inativo, de origem ou de destino: SECTOR_INACTIVE", async () => {
    const { uld, carga } = await pair();
    await insertShift(db, { sectorId: uld.id });
    await deactivateSector(db, carga.id);

    expect(
      await copyShifts(db, { fromSectorId: uld.id, toSectorId: carga.id }),
    ).toMatchObject({ ok: false, code: "SECTOR_INACTIVE" });

    const doca = await insertSector(db, "Doca");
    await deactivateSector(db, uld.id);
    expect(
      await copyShifts(db, { fromSectorId: uld.id, toSectorId: doca.id }),
    ).toMatchObject({ ok: false, code: "SECTOR_INACTIVE" });
    expect(await shiftsOf(doca.id)).toHaveLength(0);
  });

  it("depois de concluída a configuração recusa (SETUP_COMPLETED), sem copiar", async () => {
    const { uld, carga } = await pair();
    await insertShift(db, { sectorId: uld.id });
    await setSetupCompletedAt(db, DONE);

    expect(
      await copyShifts(db, { fromSectorId: uld.id, toSectorId: carga.id }),
    ).toMatchObject({ ok: false, code: "SETUP_COMPLETED" });
    expect(await shiftsOf(carga.id)).toHaveLength(0);
  });

  it("não mexe nos itens: copiar turnos não copia itens", async () => {
    const { uld, carga } = await pair();
    await insertShift(db, { sectorId: uld.id });
    await insertItem(db, { sectorId: uld.id });

    await copyShifts(db, { fromSectorId: uld.id, toSectorId: carga.id });

    expect(await itemsOf(carga.id)).toHaveLength(0);
  });

  it("o nome igual nos dois setores não conflita (a unicidade é por setor)", async () => {
    const { uld, carga } = await pair();
    await insertShift(db, { sectorId: uld.id, name: "Turno 1" });

    const result = await copyShifts(db, {
      fromSectorId: uld.id,
      toSectorId: carga.id,
    });

    expect(result).toEqual({ ok: true, count: 1 });
    expect((await shiftsOf(uld.id))[0]?.name).toBe("Turno 1");
    expect((await shiftsOf(carga.id))[0]?.name).toBe("Turno 1");
  });
});

describe("copyItems", () => {
  async function pair() {
    const uld = await insertSector(db, "ULD");
    const carga = await insertSector(db, "Carga");
    return { uld, carga };
  }

  it("copia nome, unidade e tipo, na ordem da lista, e devolve quantos; a origem não muda", async () => {
    const { uld, carga } = await pair();
    await insertItem(db, {
      sectorId: uld.id,
      name: "Rede danificada",
      unit: "unidade",
      kind: "control",
    });
    await insertItem(db, {
      sectorId: uld.id,
      name: "Fita",
      unit: "rolo",
      kind: "stock",
    });
    await insertItem(db, {
      sectorId: uld.id,
      name: "Lona (m²)",
      unit: "metro quadrado",
      kind: "stock",
    });
    const before = await itemsOf(uld.id);

    const result = await copyItems(db, {
      fromSectorId: uld.id,
      toSectorId: carga.id,
    });

    expect(result).toEqual({ ok: true, count: 3 });
    expect(await itemsOf(uld.id)).toEqual(before);
    expect(await itemsOf(carga.id)).toEqual([
      {
        name: "Rede danificada",
        unit: "unidade",
        kind: "control",
        sortOrder: 1,
        active: true,
      },
      {
        name: "Fita",
        unit: "rolo",
        kind: "stock",
        sortOrder: 2,
        active: true,
      },
      // Unidade fora da lista (o "Outro") também vai igual.
      {
        name: "Lona (m²)",
        unit: "metro quadrado",
        kind: "stock",
        sortOrder: 3,
        active: true,
      },
    ]);
  });

  it("só os itens ativos da origem são copiados", async () => {
    const { uld, carga } = await pair();
    await insertItem(db, { sectorId: uld.id, name: "Ativo" });
    await insertItem(db, { sectorId: uld.id, name: "Inativo", active: false });

    expect(
      await copyItems(db, { fromSectorId: uld.id, toSectorId: carga.id }),
    ).toEqual({ ok: true, count: 1 });
  });

  it("muitos itens: copia todos", async () => {
    const { uld, carga } = await pair();
    await db.insert(item).values(
      Array.from({ length: 120 }, (_, i) => ({
        sectorId: uld.id,
        name: `Item ${i + 1}`,
        unit: "unidade",
        kind: "control" as const,
        sortOrder: i + 1,
      })),
    );

    expect(
      await copyItems(db, { fromSectorId: uld.id, toSectorId: carga.id }),
    ).toEqual({ ok: true, count: 120 });
    expect(await itemsOf(carga.id)).toHaveLength(120);
  });

  it("o destino já tem item: COPY_UNAVAILABLE, nada é copiado; de novo no mesmo destino também recusa", async () => {
    const { uld, carga } = await pair();
    await insertItem(db, { sectorId: uld.id, name: "Rede" });
    await insertItem(db, { sectorId: carga.id, name: "Outra", active: false });

    expect(
      await copyItems(db, { fromSectorId: uld.id, toSectorId: carga.id }),
    ).toEqual({
      ok: false,
      code: "COPY_UNAVAILABLE",
      message: "Carga já tem itens. A cópia só vale para um setor sem itens.",
    });

    const doca = await insertSector(db, "Doca");
    expect(
      await copyItems(db, { fromSectorId: uld.id, toSectorId: doca.id }),
    ).toEqual({ ok: true, count: 1 });
    expect(
      await copyItems(db, { fromSectorId: uld.id, toSectorId: doca.id }),
    ).toMatchObject({ ok: false, code: "COPY_UNAVAILABLE" });
    expect(await itemsOf(doca.id)).toHaveLength(1);
  });

  it("origem sem item (ou só inativos): COPY_UNAVAILABLE com o nome da origem", async () => {
    const { uld, carga } = await pair();

    expect(
      await copyItems(db, { fromSectorId: uld.id, toSectorId: carga.id }),
    ).toEqual({
      ok: false,
      code: "COPY_UNAVAILABLE",
      message: "ULD não tem itens para copiar.",
    });
    await insertItem(db, { sectorId: uld.id, active: false });
    expect(
      await copyItems(db, { fromSectorId: uld.id, toSectorId: carga.id }),
    ).toMatchObject({ ok: false, code: "COPY_UNAVAILABLE" });
  });

  it("mesmo setor, inexistente, inativo e concluída: INVALID_INPUT, NOT_FOUND, SECTOR_INACTIVE e SETUP_COMPLETED", async () => {
    const { uld, carga } = await pair();
    await insertItem(db, { sectorId: uld.id });

    expect(
      await copyItems(db, { fromSectorId: uld.id, toSectorId: uld.id }),
    ).toMatchObject({ ok: false, code: "INVALID_INPUT" });
    expect(
      await copyItems(db, { fromSectorId: UNKNOWN_ID, toSectorId: carga.id }),
    ).toMatchObject({ ok: false, code: "NOT_FOUND" });
    await deactivateSector(db, carga.id);
    expect(
      await copyItems(db, { fromSectorId: uld.id, toSectorId: carga.id }),
    ).toMatchObject({ ok: false, code: "SECTOR_INACTIVE" });
    await setSetupCompletedAt(db, DONE);
    expect(
      await copyItems(db, { fromSectorId: uld.id, toSectorId: carga.id }),
    ).toMatchObject({ ok: false, code: "SETUP_COMPLETED" });
    expect(await itemsOf(carga.id)).toHaveLength(0);
  });

  it("não mexe nos turnos: copiar itens não copia turnos", async () => {
    const { uld, carga } = await pair();
    await insertItem(db, { sectorId: uld.id });
    await insertShift(db, { sectorId: uld.id });

    await copyItems(db, { fromSectorId: uld.id, toSectorId: carga.id });

    expect(await shiftsOf(carga.id)).toHaveLength(0);
  });
});
