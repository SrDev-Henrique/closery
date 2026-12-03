import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { operationSettings } from "@/db/schema/operation";

import { createTestDb, resetDb, type TestDb } from "../../../test/db";

const holder = vi.hoisted(() => ({ db: null as unknown }));

vi.mock("@/db", () => ({
  get db() {
    return holder.db;
  },
}));

import { getSetupCompletedAt, isSetupComplete } from "./setup";
import { lockSetupState, readSetupCompletedAt } from "./setupState";

const DONE = new Date("2026-12-01T14:30:00.000Z");

let client: PGlite;
let db: TestDb;

beforeAll(async () => {
  ({ client, db } = await createTestDb());
  holder.db = db;
});

afterAll(async () => {
  await client.close();
});

beforeEach(async () => {
  await resetDb(client);
});

async function rows() {
  return db.select().from(operationSettings);
}

describe("readSetupCompletedAt", () => {
  it("linha ausente (o banco dos testes, depois do resetDb): nulo, não concluída", async () => {
    expect(await readSetupCompletedAt(db)).toBeNull();
  });

  it("linha com a data nula: nulo", async () => {
    await db.insert(operationSettings).values({});

    expect(await readSetupCompletedAt(db)).toBeNull();
  });

  it("linha com a data: o instante gravado, sem deslocamento de fuso (UTC)", async () => {
    await db.insert(operationSettings).values({ setupCompletedAt: DONE });

    expect(await readSetupCompletedAt(db)).toEqual(DONE);
  });
});

describe("getSetupCompletedAt e isSetupComplete (o que o portão lê)", () => {
  it("sem linha ou com a data nula: não concluída", async () => {
    expect(await getSetupCompletedAt()).toBeNull();
    expect(await isSetupComplete()).toBe(false);

    await db.insert(operationSettings).values({});

    expect(await getSetupCompletedAt()).toBeNull();
    expect(await isSetupComplete()).toBe(false);
  });

  it("com a data: concluída, com o instante", async () => {
    await db.insert(operationSettings).values({ setupCompletedAt: DONE });

    expect(await getSetupCompletedAt()).toEqual(DONE);
    expect(await isSetupComplete()).toBe(true);
  });
});

describe("lockSetupState", () => {
  it.each([
    "share",
    "update",
  ] as const)("com a linha ausente (%s): cria a linha, sem data, e devolve nulo", async (mode) => {
    const result = await db.transaction((tx) => lockSetupState(tx, mode));

    expect(result).toBeNull();
    const all = await rows();
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ id: "operation", setupCompletedAt: null });
  });

  it.each([
    "share",
    "update",
  ] as const)("com a configuração concluída (%s): devolve a data e não mexe nela", async (mode) => {
    await db.insert(operationSettings).values({ setupCompletedAt: DONE });

    const result = await db.transaction((tx) => lockSetupState(tx, mode));

    expect(result).toEqual(DONE);
    expect(await readSetupCompletedAt(db)).toEqual(DONE);
  });

  it("várias chamadas seguidas continuam com uma linha só", async () => {
    for (let i = 0; i < 4; i++) {
      await db.transaction((tx) => lockSetupState(tx, "share"));
      await db.transaction((tx) => lockSetupState(tx, "update"));
    }

    expect(await rows()).toHaveLength(1);
  });

  it("não regrava a linha que já tem a data (o ON CONFLICT DO NOTHING)", async () => {
    await db.insert(operationSettings).values({ setupCompletedAt: DONE });
    const [before] = await rows();

    await db.transaction((tx) => lockSetupState(tx, "update"));

    const [after] = await db
      .select()
      .from(operationSettings)
      .where(eq(operationSettings.id, "operation"));
    expect(after).toEqual(before);
  });
});
