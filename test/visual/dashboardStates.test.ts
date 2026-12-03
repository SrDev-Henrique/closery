import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { item } from "@/db/schema/catalog";
import { handover, handoverItem } from "@/db/schema/handovers";
import { request } from "@/db/schema/requests";
import { getControlsData } from "@/features/dashboard/controls";
import { getPassagesData } from "@/features/dashboard/passages";
import { getStockData } from "@/features/dashboard/stock";
import type { DashboardQuery } from "@/features/dashboard/types";

import { seedState } from "../../scripts/visual/seed/states/index";
import {
  saoPauloDate,
  sectorIdByName,
  type WorldFile,
} from "../../scripts/visual/seed/world";
import {
  DASHBOARD_ITEMS,
  VISUAL_ITEMS,
  VISUAL_SECTORS,
} from "../../scripts/visual/vocabulary.mjs";
import { authzOf } from "../authz";
import { createTestDb, resetDb, type TestDb } from "../db";
import { NOW, setupWorld, worldSnapshot } from "./cadastrosWorld";

// O estado "Com dados" do Dashboard (e o "Sem dados" depois dele), lido pelas MESMAS consultas que o /dashboard usa:
// o que o teste confere é o que a tela mostra (itens de controle com série e turnos, itens de estoque com pontos e
// média, as passagens por situação), não o que a tabela guarda.

// 18:00 em São Paulo, o instante do app visual: o Turno 1 de hoje já terminou e o 2 e o 3 não.
const VISUAL_NOW = new Date("2026-11-27T21:00:00Z");
const CLOCKS = [
  ["meio-dia", NOW],
  ["fim da tarde", VISUAL_NOW],
] as const;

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

const ADMIN = authzOf({ role: "admin" });

/** Os últimos 7 dias (o que o /dashboard abre) e os 7 anteriores. */
function queryOf(sectorId: string | null, now: Date): DashboardQuery {
  return {
    sectorId,
    period: { from: saoPauloDate(now, -6), to: saoPauloDate(now, 0) },
    previous: { from: saoPauloDate(now, -13), to: saoPauloDate(now, -7) },
  };
}

function sectorOf(name: string): string {
  const id = world.sectors[name];
  if (!id) throw new Error(`teste: setor ${name} ausente no world`);
  return id;
}

async function read(sectorName: string, now: Date) {
  const query = queryOf(sectorOf(sectorName), now);
  return {
    query,
    controls: await getControlsData(db, ADMIN, query),
    stock: await getStockData(db, ADMIN, query),
    passages: await getPassagesData(db, ADMIN, query, now),
  };
}

describe.each(CLOCKS)("dashboard:dados-admin-escuro às %s", (_label, now) => {
  beforeEach(async () => {
    await seedState(db, "dashboard:dados-admin-escuro", { now });
  });

  it("controles: dois itens com total, anterior, média, série de 14 dias e um segmento por turno", async () => {
    const { query, controls } = await read("ULD", now);
    expect(controls.totalItems).toBe(2);
    expect(controls.items.map((entry) => entry.name)).toEqual([
      VISUAL_ITEMS.ULD?.[0],
      VISUAL_ITEMS.ULD?.[2],
    ]);
    for (const entry of controls.items) {
      expect(entry.total, entry.name).toBeGreaterThan(0);
      expect(entry.previousTotal, entry.name).toBeGreaterThan(0);
      expect(entry.handoverCount, entry.name).toBeGreaterThan(1);
      expect(entry.average, entry.name).toBeGreaterThan(0);
      // Um segmento por turno do setor, com os três slots de cor; e mais de um turno com contagem.
      expect(
        entry.segments.map((segment) => segment.slot),
        entry.name,
      ).toEqual([1, 2, 3]);
      expect(
        entry.segments.filter((segment) => segment.total > 0).length,
        entry.name,
      ).toBeGreaterThan(1);
      expect(
        entry.segments.reduce((sum, segment) => sum + segment.total, 0),
        entry.name,
      ).toBe(entry.total);
      expect(
        entry.segments.reduce((sum, segment) => sum + segment.previousTotal, 0),
        entry.name,
      ).toBe(entry.previousTotal);
      // Os 14 dias contíguos, do anterior ao atual, com o dia sem passagem em zero e os outros com contagem.
      expect(entry.series).toHaveLength(14);
      expect(entry.series[0]?.date).toBe(query.previous.from);
      expect(entry.series.at(-1)?.date).toBe(query.period.to);
      const emptyDays = entry.series
        .filter((point) => point.total === 0)
        .map((point) => point.date);
      expect(emptyDays).toContain(saoPauloDate(now, -3));
      expect(emptyDays).toContain(saoPauloDate(now, -10));
      expect(emptyDays.length).toBeLessThan(entry.series.length / 2);
      for (const point of entry.series) expect(point.parts).toHaveLength(3);
    }
  });

  it("controles: um item sobe e o outro cai contra o período anterior", async () => {
    const { controls } = await read("ULD", now);
    const [rising, falling] = controls.items;
    expect(rising?.total).toBeGreaterThan(rising?.previousTotal ?? 0);
    expect(falling?.total).toBeLessThan(falling?.previousTotal ?? 0);
  });

  it("estoque: dois itens com a última contagem, os 7 pontos (com dias sem contagem) e a média dos dias contados", async () => {
    const { query, stock } = await read("ULD", now);
    expect(stock.totalItems).toBe(2);
    expect(stock.items.map((entry) => [entry.name, entry.unit])).toEqual([
      [VISUAL_ITEMS.ULD?.[1], DASHBOARD_ITEMS.stockUnit],
      [DASHBOARD_ITEMS.extraStock.name, DASHBOARD_ITEMS.extraStock.unit],
    ]);
    for (const entry of stock.items) {
      expect(entry.last, entry.name).not.toBeNull();
      expect(entry.last?.quantity, entry.name).toBeGreaterThanOrEqual(0);
      expect(entry.last?.unit, entry.name).toBe(entry.unit);
      expect(entry.lastBeforePeriod, entry.name).toBe(false);
      expect(entry.points, entry.name).toHaveLength(7);
      expect(entry.points[0]?.date).toBe(query.period.from);
      expect(entry.points.at(-1)?.date).toBe(query.period.to);
      const counted = entry.points.flatMap((point) =>
        point.quantity === null ? [] : [point.quantity],
      );
      expect(counted.length, entry.name).toBeGreaterThan(1);
      expect(counted.length, entry.name).toBeLessThan(entry.points.length);
      // Os valores variam de um dia para o outro.
      expect(new Set(counted).size, entry.name).toBeGreaterThan(2);
      const mean =
        counted.reduce((sum, value) => sum + value, 0) / counted.length;
      expect(entry.average, entry.name).toBeCloseTo(mean, 9);
    }
    // O segundo item entrou no catálogo há poucos dias: tem mais dias sem contagem que o primeiro.
    const empties = stock.items.map(
      (entry) => entry.points.filter((point) => point.quantity === null).length,
    );
    expect(empties[1]).toBeGreaterThan(empties[0] ?? 0);
  });

  it("passagens: os três turnos, confirmadas, aguardando, não confirmadas e dias sem passagem", async () => {
    const { query, passages } = await read("ULD", now);
    expect(passages.confirmed).toBeGreaterThan(0);
    expect(passages.awaiting).toBe(1);
    expect(passages.unconfirmed).toBeGreaterThan(0);
    expect(passages.missing).toBeGreaterThan(0);
    // Toda passagem entregue estava esperada, e o que não foi entregue é "sem passagem".
    expect(passages.delivered + passages.missing).toBe(passages.expected);
    expect(passages.delivered).toBe(
      passages.confirmed + passages.awaiting + passages.unconfirmed,
    );
    const rows = await db
      .select({ shiftId: handover.shiftId, date: handover.operationalDate })
      .from(handover);
    const inPeriod = rows.filter(
      (row) => row.date >= query.period.from && row.date <= query.period.to,
    );
    expect(new Set(inPeriod.map((row) => row.shiftId)).size).toBe(3);
    expect(new Set(rows.map((row) => row.date)).size).toBeGreaterThan(8);
  });

  it("todas as passagens entregues levam o snapshot de cada linha, e a solicitação aberta continua", async () => {
    const lines = await db.select().from(handoverItem);
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) {
      expect(line.itemNameSnapshot).not.toBeNull();
      expect(line.itemUnitSnapshot).not.toBeNull();
      expect(line.itemKindSnapshot).not.toBeNull();
      expect(line.quantity).toBeGreaterThanOrEqual(0);
    }
    const kinds = new Set(lines.map((line) => line.itemKindSnapshot));
    expect(kinds).toEqual(new Set(["control", "stock"]));
    const requests = await db.select().from(request);
    expect(requests.map((row) => row.status)).toEqual(["requested"]);
  });

  it("o colega do setor (operador) vê os mesmos números que a administradora", async () => {
    const { query, controls, stock, passages } = await read("ULD", now);
    const colleague = authzOf({ role: "operator", sectorId: sectorOf("ULD") });
    const own = { ...query, sectorId: null };
    expect(await getControlsData(db, colleague, own)).toEqual(controls);
    expect(await getStockData(db, colleague, own)).toEqual(stock);
    expect(await getPassagesData(db, colleague, own, now)).toEqual(passages);
  });
});

describe("dashboard:dados com --setor", () => {
  it.each(
    VISUAL_SECTORS.map((entry) => entry.name),
  )("%s: dois itens de controle e dois de estoque, com contagens", async (name) => {
    await seedState(db, "dashboard:dados-admin-escuro", {
      now: VISUAL_NOW,
      sector: name,
    });
    const { controls, stock, passages } = await read(name, VISUAL_NOW);
    expect(controls.items).toHaveLength(2);
    expect(stock.items).toHaveLength(2);
    for (const entry of controls.items) expect(entry.total).toBeGreaterThan(0);
    for (const entry of stock.items) expect(entry.last).not.toBeNull();
    expect(passages.confirmed).toBeGreaterThan(0);
    // O estado só mexe no catálogo do setor pedido.
    const other = VISUAL_SECTORS.find((entry) => entry.name !== name)?.name;
    expect(other).toBeDefined();
    const untouched = await db
      .select({ kind: item.kind, unit: item.unit })
      .from(item)
      .where(eq(item.sectorId, sectorOf(other ?? "")));
    for (const row of untouched) {
      expect(row).toEqual({ kind: "control", unit: "unidade" });
    }
  });
});

describe("dashboard:dados e vazio: um não deixa nada para o outro", () => {
  async function emptyReading(now: Date) {
    return read("ULD", now);
  }

  it("Sem dados: nenhuma passagem, nenhuma contagem e nenhum item de estoque", async () => {
    await seedState(db, "dashboard:vazio-admin-escuro", { now: VISUAL_NOW });
    const { controls, stock, passages } = await emptyReading(VISUAL_NOW);
    expect(stock).toEqual({ items: [], totalItems: 0 });
    expect(passages).toEqual({
      expected: 0,
      delivered: 0,
      confirmed: 0,
      awaiting: 0,
      unconfirmed: 0,
      missing: 0,
      listed: 0,
    });
    for (const entry of controls.items) {
      expect(entry.total, entry.name).toBe(0);
      expect(entry.previousTotal, entry.name).toBe(0);
      expect(entry.handoverCount, entry.name).toBe(0);
      expect(entry.average, entry.name).toBeNull();
      expect(entry.series.every((point) => point.total === 0)).toBe(true);
    }
    expect(await db.$count(handoverItem)).toBe(0);
  });

  it.each([
    ["Com dados e depois Sem dados", ["dashboard:dados-admin-escuro"]],
    [
      "Sem dados, Com dados e Sem dados",
      ["dashboard:vazio-admin-escuro", "dashboard:dados-admin-escuro"],
    ],
    [
      "as variantes de Com dados e depois Sem dados",
      [
        "dashboard:dados-admin-claro",
        "dashboard:dados-colega-escuro",
        "dashboard:dados-admin-escuro",
      ],
    ],
  ])("%s dá o mesmo que Sem dados sozinho", async (_label, before) => {
    await seedState(db, "dashboard:vazio-admin-escuro", { now: VISUAL_NOW });
    const alone = {
      reading: await emptyReading(VISUAL_NOW),
      world: await worldSnapshot(db),
    };

    for (const name of before) {
      await seedState(db, name, { now: VISUAL_NOW });
    }
    expect((await emptyReading(VISUAL_NOW)).stock.items.length).toBeGreaterThan(
      0,
    );
    await seedState(db, "dashboard:vazio-admin-escuro", { now: VISUAL_NOW });
    expect(await emptyReading(VISUAL_NOW)).toEqual(alone.reading);
    expect(await worldSnapshot(db)).toEqual(alone.world);
  });

  it("Com dados deixa o catálogo como estava: o Stretch volta a controle em unidade e os itens do estado saem", async () => {
    const before = await worldSnapshot(db);
    await seedState(db, "dashboard:dados-admin-escuro", { now: VISUAL_NOW });
    const names = (await db.select({ name: item.name }).from(item)).map(
      (row) => row.name,
    );
    expect(names).toContain(DASHBOARD_ITEMS.extraStock.name);
    await seedState(db, "inicio:admin", { now: VISUAL_NOW });
    const afterNames = (await db.select({ name: item.name }).from(item)).map(
      (row) => row.name,
    );
    expect(afterNames).not.toContain(DASHBOARD_ITEMS.extraStock.name);
    expect(afterNames).not.toContain(DASHBOARD_ITEMS.extraControl.name);
    const stretch = await db
      .select({ kind: item.kind, unit: item.unit })
      .from(item)
      .where(eq(item.sectorId, await sectorIdByName(db, "ULD")));
    expect(stretch.every((row) => row.kind === "control")).toBe(true);
    expect(stretch.every((row) => row.unit === "unidade")).toBe(true);
    expect((await worldSnapshot(db)).items).toEqual(before.items);
  });

  it("Com dados duas vezes seguidas não dobra nada", async () => {
    await seedState(db, "dashboard:dados-admin-escuro", { now: VISUAL_NOW });
    const once = {
      handovers: await db.$count(handover),
      lines: await db.$count(handoverItem),
      items: await db.$count(item),
    };
    await seedState(db, "dashboard:dados-admin-escuro", { now: VISUAL_NOW });
    expect({
      handovers: await db.$count(handover),
      lines: await db.$count(handoverItem),
      items: await db.$count(item),
    }).toEqual(once);
    expect(once.handovers).toBeGreaterThan(20);
    // Os 9 itens do mundo e o de estoque que o estado cria no ULD (que já tem dois de controle).
    expect(once.items).toBe(10);
  });
});
