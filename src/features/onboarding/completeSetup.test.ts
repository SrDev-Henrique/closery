import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { operationSettings } from "@/db/schema/operation";

import { createTestDb, resetDb, type TestDb } from "../../../test/db";
import {
  deactivateSector,
  insertDestination,
  insertItem,
  insertSector,
  insertShift,
  setSetupCompletedAt,
} from "../../../test/fixtures";
import { completeSetup } from "./completeSetup";
import { readSetupCompletedAt } from "./setupState";
import { copyShifts, deleteShift } from "./structure";

const NOW = new Date("2026-12-03T12:00:00.000Z");
const LATER = new Date("2026-12-04T09:30:00.000Z");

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
  await setSetupCompletedAt(db, null);
});

// Uma operação pronta para concluir: um setor com turno e item, e um destino.
async function readyOperation() {
  const uld = await insertSector(db, "ULD");
  await insertShift(db, { sectorId: uld.id, name: "Manhã" });
  await insertItem(db, { sectorId: uld.id, name: "Rede" });
  await insertDestination(db, { name: "Almoxarifado" });
  return uld;
}

async function settingsRows() {
  return db.select().from(operationSettings);
}

describe("completeSetup: o caminho feliz", () => {
  it("grava a data da conclusão (a do `now` recebido) e devolve ok", async () => {
    await readyOperation();

    const result = await completeSetup(db, NOW);

    expect(result).toEqual({ ok: true });
    expect(await readSetupCompletedAt(db)).toEqual(NOW);
  });

  it("deixa uma linha só, a singleton, com `updated_at` igual à conclusão", async () => {
    await readyOperation();

    await completeSetup(db, NOW);

    const rows = await settingsRows();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: "operation",
      setupCompletedAt: NOW,
      updatedAt: NOW,
    });
  });

  it("vários setores, cada um completo, e vários destinos: conclui", async () => {
    const uld = await readyOperation();
    const carga = await insertSector(db, "Carga");
    await insertShift(db, { sectorId: carga.id });
    await insertItem(db, { sectorId: carga.id });
    await insertDestination(db);
    expect(uld.id).toBeTruthy();

    expect(await completeSetup(db, NOW)).toEqual({ ok: true });
  });

  it("um de cada (o limite): conclui", async () => {
    const uld = await insertSector(db, "ULD");
    await insertShift(db, { sectorId: uld.id });
    await insertItem(db, { sectorId: uld.id });
    await insertDestination(db);

    expect(await completeSetup(db, NOW)).toEqual({ ok: true });
  });

  it("sem a linha da configuração (banco recém-esvaziado) a conclusão a cria", async () => {
    await resetDb(client);
    await readyOperation();

    expect(await completeSetup(db, NOW)).toEqual({ ok: true });
    expect(await readSetupCompletedAt(db)).toEqual(NOW);
  });
});

describe("completeSetup: cada pendência trava", () => {
  it("sem setor (e sem destino): SETUP_INCOMPLETE, a primeira mensagem e uma por etapa, e a data continua nula", async () => {
    const result = await completeSetup(db, NOW);

    expect(result).toEqual({
      ok: false,
      code: "SETUP_INCOMPLETE",
      message: "Cadastre pelo menos um setor.",
      fieldErrors: {
        setores: "Cadastre pelo menos um setor.",
        destinos: "Cadastre pelo menos um destino.",
      },
    });
    expect(await readSetupCompletedAt(db)).toBeNull();
  });

  it("setor sem turno: trava com a mensagem de Turnos", async () => {
    const uld = await insertSector(db, "ULD");
    await insertItem(db, { sectorId: uld.id });
    await insertDestination(db);

    const result = await completeSetup(db, NOW);

    expect(result).toEqual({
      ok: false,
      code: "SETUP_INCOMPLETE",
      message: "ULD ainda não tem turnos.",
      fieldErrors: { turnos: "ULD ainda não tem turnos." },
    });
    expect(await readSetupCompletedAt(db)).toBeNull();
  });

  it("setor sem item: trava com a mensagem de Itens", async () => {
    const uld = await insertSector(db, "ULD");
    await insertShift(db, { sectorId: uld.id });
    await insertDestination(db);

    const result = await completeSetup(db, NOW);

    expect(result).toMatchObject({
      ok: false,
      code: "SETUP_INCOMPLETE",
      message: "ULD ainda não tem itens.",
      fieldErrors: { itens: "ULD ainda não tem itens." },
    });
    expect(await readSetupCompletedAt(db)).toBeNull();
  });

  it("sem destino: trava com a mensagem de Destinos", async () => {
    const uld = await insertSector(db, "ULD");
    await insertShift(db, { sectorId: uld.id });
    await insertItem(db, { sectorId: uld.id });

    const result = await completeSetup(db, NOW);

    expect(result).toMatchObject({
      ok: false,
      code: "SETUP_INCOMPLETE",
      message: "Cadastre pelo menos um destino.",
      fieldErrors: { destinos: "Cadastre pelo menos um destino." },
    });
    expect(await readSetupCompletedAt(db)).toBeNull();
  });

  it("vários setores com pendência: a mensagem os junta em português, em ordem de criação", async () => {
    const uld = await insertSector(db, "ULD", {
      createdAt: new Date("2026-12-01T12:00:00.000Z"),
    });
    const carga = await insertSector(db, "Carga", {
      createdAt: new Date("2026-12-02T12:00:00.000Z"),
    });
    const doca = await insertSector(db, "Doca");
    await insertShift(db, { sectorId: doca.id });
    await insertItem(db, { sectorId: uld.id });
    await insertItem(db, { sectorId: carga.id });
    await insertDestination(db);

    const result = await completeSetup(db, NOW);

    expect(result).toMatchObject({
      ok: false,
      message: "ULD e Carga ainda não têm turnos.",
      fieldErrors: {
        turnos: "ULD e Carga ainda não têm turnos.",
        itens: "Doca ainda não tem itens.",
      },
    });
  });

  it("pendências em todas as etapas: a primeira mensagem é a da etapa mais cedo", async () => {
    await insertSector(db, "ULD");

    const result = await completeSetup(db, NOW);

    expect(result).toMatchObject({
      ok: false,
      code: "SETUP_INCOMPLETE",
      message: "ULD ainda não tem turnos.",
    });
    if (result.ok) throw new Error("devia falhar");
    expect(Object.keys(result.fieldErrors ?? {})).toEqual([
      "turnos",
      "itens",
      "destinos",
    ]);
  });
});

describe('completeSetup: só conta o que está "ativo" (a regra da administração, P26)', () => {
  it("turno inativo não conta: o setor segue sem turno", async () => {
    const uld = await insertSector(db, "ULD");
    await insertShift(db, { sectorId: uld.id, active: false });
    await insertItem(db, { sectorId: uld.id });
    await insertDestination(db);

    expect(await completeSetup(db, NOW)).toMatchObject({
      ok: false,
      message: "ULD ainda não tem turnos.",
    });
  });

  it("item inativo não conta", async () => {
    const uld = await insertSector(db, "ULD");
    await insertShift(db, { sectorId: uld.id });
    await insertItem(db, { sectorId: uld.id, active: false });
    await insertDestination(db);

    expect(await completeSetup(db, NOW)).toMatchObject({
      ok: false,
      message: "ULD ainda não tem itens.",
    });
  });

  it("destino inativo não conta", async () => {
    const uld = await insertSector(db, "ULD");
    await insertShift(db, { sectorId: uld.id });
    await insertItem(db, { sectorId: uld.id });
    await insertDestination(db, { active: false });

    expect(await completeSetup(db, NOW)).toMatchObject({
      ok: false,
      message: "Cadastre pelo menos um destino.",
    });
  });

  it("setor inativo é ignorado: o completo basta, e o inativo vazio não trava", async () => {
    await readyOperation();
    const velho = await insertSector(db, "Velho");
    await deactivateSector(db, velho.id);

    expect(await completeSetup(db, NOW)).toEqual({ ok: true });
  });

  it("só setor inativo: é como não ter setor", async () => {
    const uld = await insertSector(db, "ULD");
    await insertShift(db, { sectorId: uld.id });
    await insertItem(db, { sectorId: uld.id });
    await insertDestination(db);
    await deactivateSector(db, uld.id);

    expect(await completeSetup(db, NOW)).toMatchObject({
      ok: false,
      message: "Cadastre pelo menos um setor.",
    });
  });

  it("os turnos e itens de outro setor não valem para este", async () => {
    const uld = await insertSector(db, "ULD");
    const carga = await insertSector(db, "Carga");
    await insertShift(db, { sectorId: uld.id });
    await insertItem(db, { sectorId: uld.id });
    await insertDestination(db);
    expect(carga.id).toBeTruthy();

    expect(await completeSetup(db, NOW)).toMatchObject({
      ok: false,
      message: "Carga ainda não tem turnos.",
      fieldErrors: {
        turnos: "Carga ainda não tem turnos.",
        itens: "Carga ainda não tem itens.",
      },
    });
  });
});

describe("completeSetup: idempotência", () => {
  it("já concluída: ok sem mexer na data (a original fica)", async () => {
    await readyOperation();
    await completeSetup(db, NOW);

    const again = await completeSetup(db, LATER);

    expect(again).toEqual({ ok: true });
    expect(await readSetupCompletedAt(db)).toEqual(NOW);
  });

  it("já concluída, mesmo que hoje faltasse algo (a estrutura mudou na Administração): ok, sem revalidar", async () => {
    const uld = await readyOperation();
    await completeSetup(db, NOW);
    await deactivateSector(db, uld.id);

    expect(await completeSetup(db, LATER)).toEqual({ ok: true });
    expect(await readSetupCompletedAt(db)).toEqual(NOW);
  });

  it("três chamadas seguidas (duas abas, clique duplo): todas ok e uma data só", async () => {
    await readyOperation();

    const results = [
      await completeSetup(db, NOW),
      await completeSetup(db, LATER),
      await completeSetup(db, LATER),
    ];

    expect(results).toEqual([{ ok: true }, { ok: true }, { ok: true }]);
    expect(await readSetupCompletedAt(db)).toEqual(NOW);
    expect(await settingsRows()).toHaveLength(1);
  });

  it("uma data já gravada de fora (a migração de quem tinha setores) também vale como concluída", async () => {
    await setSetupCompletedAt(db, LATER);

    expect(await completeSetup(db, NOW)).toEqual({ ok: true });
    expect(await readSetupCompletedAt(db)).toEqual(LATER);
  });

  it("recusa antes e aceita depois, em sequência: corrigir a pendência e concluir de novo funciona", async () => {
    const uld = await insertSector(db, "ULD");
    await insertShift(db, { sectorId: uld.id });
    await insertDestination(db);
    expect(await completeSetup(db, NOW)).toMatchObject({
      ok: false,
      message: "ULD ainda não tem itens.",
    });
    expect(await readSetupCompletedAt(db)).toBeNull();

    await insertItem(db, { sectorId: uld.id });

    expect(await completeSetup(db, LATER)).toEqual({ ok: true });
    expect(await readSetupCompletedAt(db)).toEqual(LATER);
  });
});

describe("completeSetup e as ações destrutivas, em sequência (o PGlite não prova concorrência)", () => {
  it("excluir antes de concluir: o turno sai e a conclusão enxerga a pendência", async () => {
    const uld = await readyOperation();
    const [only] = await db.query.shift.findMany({
      where: (table, { eq: equals }) => equals(table.sectorId, uld.id),
    });
    if (!only) throw new Error("fixture: turno ausente");

    expect(await deleteShift(db, { id: only.id })).toEqual({ ok: true });

    expect(await completeSetup(db, NOW)).toMatchObject({
      ok: false,
      message: "ULD ainda não tem turnos.",
    });
  });

  it("excluir depois de concluir: recusa com SETUP_COMPLETED e o turno fica", async () => {
    const uld = await readyOperation();
    await completeSetup(db, NOW);
    const [only] = await db.query.shift.findMany({
      where: (table, { eq: equals }) => equals(table.sectorId, uld.id),
    });
    if (!only) throw new Error("fixture: turno ausente");

    expect(await deleteShift(db, { id: only.id })).toMatchObject({
      ok: false,
      code: "SETUP_COMPLETED",
    });
    expect(await db.query.shift.findMany()).toHaveLength(1);
  });

  it("copiar depois de concluir: recusa, e o setor de destino segue sem turnos", async () => {
    const uld = await readyOperation();
    const carga = await insertSector(db, "Carga");
    await insertShift(db, { sectorId: carga.id });
    await insertItem(db, { sectorId: carga.id });
    await completeSetup(db, NOW);
    const doca = await insertSector(db, "Doca");

    expect(
      await copyShifts(db, { fromSectorId: uld.id, toSectorId: doca.id }),
    ).toMatchObject({ ok: false, code: "SETUP_COMPLETED" });
    expect(
      await db.query.shift.findMany({
        where: (table, { eq: equals }) => equals(table.sectorId, doca.id),
      }),
    ).toHaveLength(0);
  });

  it("a conclusão não mexe no cadastro: setores, turnos, itens e destinos ficam como estavam", async () => {
    await readyOperation();

    await completeSetup(db, NOW);

    expect(await db.query.sector.findMany()).toHaveLength(1);
    expect(await db.query.shift.findMany()).toHaveLength(1);
    expect(await db.query.item.findMany()).toHaveLength(1);
    expect(await db.query.destination.findMany()).toHaveLength(1);
    const [row] = await db
      .select()
      .from(operationSettings)
      .where(eq(operationSettings.id, "operation"));
    expect(row?.setupCompletedAt).toEqual(NOW);
  });
});
