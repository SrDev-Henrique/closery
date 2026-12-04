import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createTestDb, resetDb, type TestDb } from "../../../test/db";
import {
  insertDestination,
  insertItem,
  insertSector,
  insertShift,
} from "../../../test/fixtures";
import {
  EMPTY_INACTIVE_CATALOG,
  INACTIVE_LIMIT,
  loadInactiveCatalog,
} from "./tourInactive";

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

describe("loadInactiveCatalog", () => {
  it("banco sem nada desativado: tudo vazio, e o vazio exportado é o mesmo formato", async () => {
    const active = await insertSector(db, "Doca");
    await insertShift(db, { sectorId: active.id });
    await insertItem(db, { sectorId: active.id });
    await insertDestination(db);

    expect(await loadInactiveCatalog(db)).toEqual(EMPTY_INACTIVE_CATALOG);
  });

  it("traz só o desativado de cada tipo, com o horário em HH:mm", async () => {
    const doca = await insertSector(db, "Doca");
    const inactiveSector = await insertSector(db, "Pátio", { active: false });
    const offShift = await insertShift(db, {
      sectorId: doca.id,
      name: "Madrugada",
      startsAt: "22:00",
      endsAt: "06:00",
      active: false,
    });
    await insertShift(db, { sectorId: doca.id, name: "Dia" });
    const offItem = await insertItem(db, {
      sectorId: doca.id,
      name: "Redes",
      unit: "rolo",
      kind: "stock",
      active: false,
    });
    await insertItem(db, { sectorId: doca.id, name: "Paletes" });
    const offDestination = await insertDestination(db, {
      name: "Almoxarifado",
      active: false,
    });
    await insertDestination(db, { name: "Oficina" });

    const catalog = await loadInactiveCatalog(db);

    expect(catalog.sectors).toEqual([
      { id: inactiveSector.id, name: "Pátio", color: "lilac" },
    ]);
    expect(catalog.shifts).toEqual([
      {
        id: offShift.id,
        sectorId: doca.id,
        name: "Madrugada",
        startsAt: "22:00",
        endsAt: "06:00",
      },
    ]);
    expect(catalog.items).toEqual([
      {
        id: offItem.id,
        sectorId: doca.id,
        name: "Redes",
        unit: "rolo",
        kind: "stock",
      },
    ]);
    expect(catalog.destinations).toEqual([
      { id: offDestination.id, name: "Almoxarifado" },
    ]);
  });

  it("turno e item de um setor desativado não entram (a aba do setor é onde a tela os mostra)", async () => {
    const off = await insertSector(db, "Pátio", { active: false });
    await insertShift(db, { sectorId: off.id, active: false });
    await insertItem(db, { sectorId: off.id, active: false });

    const catalog = await loadInactiveCatalog(db);

    expect(catalog.sectors).toHaveLength(1);
    expect(catalog.shifts).toEqual([]);
    expect(catalog.items).toEqual([]);
  });

  it("a leitura tem teto: nunca devolve mais que INACTIVE_LIMIT por lista", async () => {
    for (let index = 0; index < INACTIVE_LIMIT + 5; index += 1) {
      await insertDestination(db, {
        name: `Destino ${String(index).padStart(3, "0")}`,
        active: false,
      });
    }

    expect((await loadInactiveCatalog(db)).destinations).toHaveLength(
      INACTIVE_LIMIT,
    );
  });
});
