import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { destination, sector } from "@/db/schema";
import {
  commentsOf,
  countCorrections,
  countRequestEvents,
  countSessionsByEmail,
  forceRequestStatus,
  handoverItemsOf,
  handoverOf,
  isolateOperation,
  requestByDescription,
  requestOf,
  setupCompletedAtOf,
  userIdByEmail,
} from "../e2e/db";

import { createTestDb, resetDb, type TestDb } from "./db";
import {
  insertDestination,
  insertHandover,
  insertHandoverCorrection,
  insertHandoverItem,
  insertItem,
  insertRequest,
  insertRequestComment,
  insertSector,
  insertSession,
  insertShift,
  insertUser,
  setSetupCompletedAt,
} from "./fixtures";

let client: PGlite;
let db: TestDb;

beforeAll(async () => {
  ({ client, db } = await createTestDb());
});

afterAll(async () => {
  await client.close();
});

beforeEach(async () => {
  await resetDb(client);
});

describe("countSessionsByEmail (helper do E2E)", () => {
  it("conta só as sessões da pessoa com aquele e-mail", async () => {
    const ana = await insertUser(db, {
      role: "admin",
      sectorId: null,
      email: "ana@example.test",
    });
    const davi = await insertUser(db, {
      role: "admin",
      sectorId: null,
      email: "davi@example.test",
    });
    await insertSession(db, { userId: ana.id });
    await insertSession(db, { userId: ana.id });
    await insertSession(db, { userId: davi.id });

    expect(await countSessionsByEmail(db, "ana@example.test")).toBe(2);
    expect(await countSessionsByEmail(db, "davi@example.test")).toBe(1);
  });

  it("zero quando a pessoa não tem sessão", async () => {
    await insertUser(db, {
      role: "admin",
      sectorId: null,
      email: "sem-sessao@example.test",
    });

    expect(await countSessionsByEmail(db, "sem-sessao@example.test")).toBe(0);
  });

  it("zero quando o e-mail não existe (nunca lança)", async () => {
    expect(await countSessionsByEmail(db, "ninguem@example.test")).toBe(0);
  });

  it("a caixa do e-mail conta: o e-mail é comparado como foi gravado", async () => {
    const ana = await insertUser(db, {
      role: "admin",
      sectorId: null,
      email: "ana@example.test",
    });
    await insertSession(db, { userId: ana.id });

    expect(await countSessionsByEmail(db, "ANA@example.test")).toBe(0);
  });
});

describe("helpers da passagem no E2E", () => {
  async function seed() {
    const sector = await insertSector(db, "Setor Teste");
    const shift = await insertShift(db, { sectorId: sector.id });
    const ana = await insertUser(db, {
      role: "operator",
      sectorId: sector.id,
      email: "ana@example.test",
    });
    const bia = await insertUser(db, { role: "operator", sectorId: sector.id });
    return { sector, shift, ana, bia };
  }

  it("userIdByEmail devolve o id e lança para e-mail desconhecido", async () => {
    const { ana } = await seed();
    expect(await userIdByEmail(db, "ana@example.test")).toBe(ana.id);
    await expect(userIdByEmail(db, "ninguem@example.test")).rejects.toThrow(
      "Pessoa ninguem@example.test não encontrada.",
    );
  });

  it("handoverOf acha a passagem pela tripla e devolve null quando não existe", async () => {
    const { sector, shift, ana, bia } = await seed();
    const ref = {
      sectorId: sector.id,
      shiftId: shift.id,
      operationalDate: "2026-11-20",
    };
    expect(await handoverOf(db, ref)).toBeNull();

    const created = await insertHandover(db, {
      sectorId: sector.id,
      shiftId: shift.id,
      operationalDate: "2026-11-20",
      status: "confirmed",
      deliveredBy: ana.id,
      confirmedBy: bia.id,
      nextShiftText: "Conferir o lacre",
    });
    expect(await handoverOf(db, ref)).toEqual({
      id: created.id,
      status: "confirmed",
      deliveredBy: ana.id,
      confirmedBy: bia.id,
      occurrencesText: "",
      nextShiftText: "Conferir o lacre",
    });
    expect(
      await handoverOf(db, { ...ref, operationalDate: "2026-11-19" }),
    ).toBeNull();
  });

  it("countCorrections conta só as correções daquela passagem", async () => {
    const { sector, shift, ana, bia } = await seed();
    const first = await insertHandover(db, {
      sectorId: sector.id,
      shiftId: shift.id,
      operationalDate: "2026-11-20",
      status: "confirmed",
      deliveredBy: ana.id,
      confirmedBy: bia.id,
    });
    const second = await insertHandover(db, {
      sectorId: sector.id,
      shiftId: shift.id,
      operationalDate: "2026-11-19",
      status: "confirmed",
      deliveredBy: ana.id,
      confirmedBy: bia.id,
    });
    await insertHandoverCorrection(db, {
      handoverId: first.id,
      field: "occurrences_text",
      correctedBy: bia.id,
    });
    await insertHandoverCorrection(db, {
      handoverId: first.id,
      field: "next_shift_text",
      correctedBy: bia.id,
    });

    expect(await countCorrections(db, first.id)).toBe(2);
    expect(await countCorrections(db, second.id)).toBe(0);
  });

  it("handoverItemsOf lista a quantidade e a observação de cada linha, só daquela passagem", async () => {
    const { sector, shift } = await seed();
    const net = await insertItem(db, {
      sectorId: sector.id,
      name: "Rede de proteção",
    });
    const tape = await insertItem(db, { sectorId: sector.id, name: "Fita" });
    const first = await insertHandover(db, {
      sectorId: sector.id,
      shiftId: shift.id,
      operationalDate: "2026-11-20",
    });
    const second = await insertHandover(db, {
      sectorId: sector.id,
      shiftId: shift.id,
      operationalDate: "2026-11-19",
    });
    await insertHandoverItem(db, {
      handoverId: first.id,
      itemId: net.id,
      quantity: 3,
      note: "Rasgada",
    });
    await insertHandoverItem(db, {
      handoverId: first.id,
      itemId: tape.id,
      quantity: 0,
    });
    await insertHandoverItem(db, {
      handoverId: second.id,
      itemId: net.id,
      quantity: 9,
    });

    const rows = await handoverItemsOf(db, first.id);
    expect(rows).toHaveLength(2);
    expect(rows).toEqual(
      expect.arrayContaining([
        { itemId: net.id, quantity: 3, note: "Rasgada" },
        { itemId: tape.id, quantity: 0, note: null },
      ]),
    );
    expect(await handoverItemsOf(db, second.id)).toEqual([
      { itemId: net.id, quantity: 9, note: null },
    ]);
    expect(
      await handoverItemsOf(db, "00000000-0000-4000-8000-000000000000"),
    ).toEqual([]);
  });
});

describe("helpers das solicitações no E2E", () => {
  async function seed() {
    const sector = await insertSector(db, "Setor Teste");
    const other = await insertSector(db, "Outro Setor");
    const ana = await insertUser(db, { role: "operator", sectorId: sector.id });
    const bia = await insertUser(db, { role: "operator", sectorId: sector.id });
    const caio = await insertUser(db, { role: "operator", sectorId: other.id });
    return { sector, other, ana, bia, caio };
  }

  it("requestOf devolve a solicitação e null quando não existe", async () => {
    const { sector, ana } = await seed();
    expect(
      await requestOf(db, "00000000-0000-4000-8000-000000000000"),
    ).toBeNull();

    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Rede para a doca",
      status: "in_transit",
    });
    expect(await requestOf(db, created.id)).toEqual({
      id: created.id,
      status: "in_transit",
      sectorId: sector.id,
      originHandoverId: null,
      description: "Rede para a doca",
    });
  });

  it("requestOf mostra a passagem de origem", async () => {
    const { sector, ana } = await seed();
    const shift = await insertShift(db, { sectorId: sector.id });
    const origin = await insertHandover(db, {
      sectorId: sector.id,
      shiftId: shift.id,
    });
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      originHandoverId: origin.id,
    });
    expect((await requestOf(db, created.id))?.originHandoverId).toBe(origin.id);
  });

  it("requestByDescription acha a mais recente com o texto exato, nunca outra", async () => {
    const { sector, other, ana, caio } = await seed();
    expect(await requestByDescription(db, "Rede única")).toBeNull();

    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Rede única",
      createdAt: new Date("2026-11-19T12:00:00Z"),
    });
    const newest = await insertRequest(db, {
      sectorId: other.id,
      createdBy: caio.id,
      description: "Rede única",
      status: "delivered",
      createdAt: new Date("2026-11-20T12:00:00Z"),
    });
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Rede única e mais",
      createdAt: new Date("2026-11-21T12:00:00Z"),
    });

    expect(await requestByDescription(db, "Rede única")).toEqual({
      id: newest.id,
      status: "delivered",
      originHandoverId: null,
    });
    expect(await requestByDescription(db, "rede única")).toBeNull();
  });

  it("countRequestEvents conta só os eventos daquela solicitação", async () => {
    const { sector, ana, bia } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
    });
    const moved = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      status: "delivered",
      statusChangedBy: bia.id,
    });
    const bare = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      events: false,
    });

    expect(await countRequestEvents(db, created.id)).toBe(1);
    expect(await countRequestEvents(db, moved.id)).toBe(2);
    expect(await countRequestEvents(db, bare.id)).toBe(0);
  });

  it("commentsOf lista do mais antigo ao mais novo, com apagado e motivo marcados", async () => {
    const { sector, ana, bia } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      status: "cancelled",
      statusChangedBy: bia.id,
      cancelReason: "Pedido duplicado",
      statusChangedAt: new Date("2026-11-20T12:00:00Z"),
    });
    const empty = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
    });
    await insertRequestComment(db, {
      requestId: created.id,
      authorId: ana.id,
      body: "Depois",
      createdAt: new Date("2026-11-20T14:00:00Z"),
    });
    await insertRequestComment(db, {
      requestId: created.id,
      authorId: bia.id,
      body: "Apagado",
      createdAt: new Date("2026-11-20T13:00:00Z"),
      deletedAt: new Date("2026-11-20T13:30:00Z"),
    });

    expect(await commentsOf(db, created.id)).toEqual([
      { body: "Pedido duplicado", deleted: false, isReason: true },
      { body: "Apagado", deleted: true, isReason: false },
      { body: "Depois", deleted: false, isReason: false },
    ]);
    expect(await commentsOf(db, empty.id)).toEqual([]);
  });

  it("forceRequestStatus muda só aquela solicitação, sem criar evento, e lança para um id que não existe", async () => {
    const { sector, ana } = await seed();
    const target = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Alvo",
    });
    const bystander = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Vizinha",
    });

    await forceRequestStatus(db, target.id, "delivered");

    expect((await requestOf(db, target.id))?.status).toBe("delivered");
    expect((await requestOf(db, bystander.id))?.status).toBe("requested");
    // Mexe por fora da tela: nenhum evento novo (só o da criação).
    expect(await countRequestEvents(db, target.id)).toBe(1);

    await expect(
      forceRequestStatus(
        db,
        "00000000-0000-4000-8000-000000000000",
        "cancelled",
      ),
    ).rejects.toThrow("não encontrada");
  });

  it("forceRequestStatus recusa uma data anterior à criação (o banco guarda a regra)", async () => {
    const { sector, ana } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      createdAt: new Date("2026-11-20T12:00:00Z"),
    });
    await expect(
      forceRequestStatus(
        db,
        created.id,
        "in_transit",
        new Date("2026-11-19T12:00:00Z"),
      ),
    ).rejects.toThrow();
    expect((await requestOf(db, created.id))?.status).toBe("requested");
  });
});

describe("setupCompletedAtOf e isolateOperation (helpers do E2E da configuração inicial)", () => {
  const DONE = new Date("2026-12-01T12:00:00Z");

  async function activeOf(table: typeof sector | typeof destination) {
    const rows = await db
      .select({ id: table.id })
      .from(table)
      .where(eq(table.active, true));
    return rows.map((row) => row.id).sort();
  }

  it("setupCompletedAtOf: nulo sem linha e nulo por concluir; a data quando concluída", async () => {
    expect(await setupCompletedAtOf(db)).toBeNull();

    await setSetupCompletedAt(db, null);
    expect(await setupCompletedAtOf(db)).toBeNull();

    await setSetupCompletedAt(db, DONE);
    expect(await setupCompletedAtOf(db)).toEqual(DONE);
  });

  it("reabre a configuração e tira de uso o que estava ativo, sem apagar nada", async () => {
    await setSetupCompletedAt(db, DONE);
    const doca = await insertSector(db, "Doca");
    const patio = await insertSector(db, "Pátio");
    const balcao = await insertDestination(db, { name: "Balcão" });

    await isolateOperation(db);

    expect(await setupCompletedAtOf(db)).toBeNull();
    expect(await activeOf(sector)).toEqual([]);
    expect(await activeOf(destination)).toEqual([]);
    // Nada foi apagado: continuam lá, só fora de uso.
    const all = await db.select({ id: sector.id }).from(sector);
    expect(all.map((row) => row.id).sort()).toEqual([doca.id, patio.id].sort());
    expect(balcao.id).toBeTruthy();
  });

  it("restore: o que o teste cadastrou sai de uso, o que estava ativo volta e a configuração volta ao que era", async () => {
    await setSetupCompletedAt(db, DONE);
    const doca = await insertSector(db, "Doca");
    const velho = await insertSector(db, "Velho", { active: false });
    const balcao = await insertDestination(db, { name: "Balcão" });
    const restore = await isolateOperation(db);
    // Durante o teste a operação é cadastrada do zero.
    const novo = await insertSector(db, "Norte");
    const novoDestino = await insertDestination(db, { name: "Oficina" });

    await restore();

    expect(await activeOf(sector)).toEqual([doca.id]);
    expect(await activeOf(destination)).toEqual([balcao.id]);
    expect(novo.id).not.toBe(velho.id);
    expect(novoDestino.id).not.toBe(balcao.id);
    expect(await setupCompletedAtOf(db)).toEqual(DONE);
  });

  it("restore devolve a configuração por concluir se era assim que estava", async () => {
    await setSetupCompletedAt(db, null);
    const restore = await isolateOperation(db);

    await restore();

    expect(await setupCompletedAtOf(db)).toBeNull();
  });
});
