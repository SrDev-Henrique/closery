import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createTestDb, resetDb, type TestDb } from "../../../test/db";
import { insertSector, insertUser } from "../../../test/fixtures";
import { listTakenCombos, TAKEN_COMBOS_LIMIT } from "./takenCombos";

const FACE_A = "11-03-08-02-20-00-00-06";
const FACE_B = "12-03-08-02-20-00-00-06";

let client: PGlite;
let db: TestDb;
let sectorId: string;

beforeAll(async () => {
  ({ client, db } = await createTestDb());
});

afterAll(async () => {
  await client.close();
});

beforeEach(async () => {
  await resetDb(client);
  sectorId = (await insertSector(db, "ULD")).id;
});

async function person(avatar: { face: string; bg: string } | null, extra = {}) {
  return insertUser(db, {
    role: "operator",
    sectorId,
    avatarFace: avatar?.face ?? null,
    avatarBg: avatar?.bg ?? null,
    ...extra,
  });
}

describe("listTakenCombos", () => {
  it("sem ninguém com avatar: lista vazia", async () => {
    const me = await person(null);
    await person(null);

    expect(await listTakenCombos(db, me.id)).toEqual([]);
  });

  it("devolve as combinações das outras pessoas, ordenadas por rosto e fundo", async () => {
    const me = await person(null);
    await person({ face: FACE_B, bg: "b6e3f4" });
    await person({ face: FACE_A, bg: "ffd5dc" });
    await person({ face: FACE_A, bg: "b6e3f4" });

    expect(await listTakenCombos(db, me.id)).toEqual([
      { face: FACE_A, bg: "b6e3f4" },
      { face: FACE_A, bg: "ffd5dc" },
      { face: FACE_B, bg: "b6e3f4" },
    ]);
  });

  it("a combinação da própria pessoa fica de fora (ela pode manter o que tem)", async () => {
    const me = await person({ face: FACE_A, bg: "ffd5dc" });
    await person({ face: FACE_A, bg: "b6e3f4" });

    expect(await listTakenCombos(db, me.id)).toEqual([
      { face: FACE_A, bg: "b6e3f4" },
    ]);
  });

  it("quem não tem avatar não entra", async () => {
    const me = await person(null);
    await person(null);
    await person({ face: FACE_A, bg: "ffd5dc" });

    expect(await listTakenCombos(db, me.id)).toHaveLength(1);
  });

  it("não devolve nome, id nem e-mail: só rosto e fundo", async () => {
    const me = await person(null);
    const ana = await person(
      { face: FACE_A, bg: "ffd5dc" },
      { name: "Ana Reservada", email: "ana.reservada@example.test" },
    );

    const combos = await listTakenCombos(db, me.id);

    for (const combo of combos) {
      expect(Object.keys(combo).sort()).toEqual(["bg", "face"]);
    }
    const serialized = JSON.stringify(combos);
    expect(serialized).not.toContain("Ana Reservada");
    expect(serialized).not.toContain("ana.reservada");
    expect(serialized).not.toContain(ana.id);
  });

  it("a combinação de uma pessoa desativada continua na lista (o índice único a conta)", async () => {
    const me = await person(null);
    await person(
      { face: FACE_A, bg: "ffd5dc" },
      { deactivatedAt: new Date("2026-11-01T00:00:00.000Z") },
    );

    expect(await listTakenCombos(db, me.id)).toEqual([
      { face: FACE_A, bg: "ffd5dc" },
    ]);
  });

  it("ator desconhecido: devolve todas as combinações em uso", async () => {
    await person({ face: FACE_A, bg: "ffd5dc" });
    await person({ face: FACE_B, bg: "b6e3f4" });

    expect(await listTakenCombos(db, "nao-existe")).toHaveLength(2);
  });

  it("o teto é uma trava larga, muito acima de uma equipe", () => {
    expect(TAKEN_COMBOS_LIMIT).toBeGreaterThanOrEqual(1000);
  });
});
