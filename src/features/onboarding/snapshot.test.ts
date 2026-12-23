import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { destination, item, shift } from "@/db/schema/catalog";
import { sector } from "@/db/schema/sectors";
import { PAGE_SIZE } from "@/features/admin/pagination";

import { createTestDb, resetDb, type TestDb } from "../../../test/db";
import {
  deactivateSector,
  insertDestination,
  insertInvite,
  insertItem,
  insertSector,
  insertShift,
} from "../../../test/fixtures";
import {
  loadSetupSnapshot,
  loadValidationSnapshot,
  SETUP_LIST_LIMITS,
} from "./snapshot";
import { initialStep, setupPendings } from "./validation";

const NOW = new Date("2026-12-03T12:00:00.000Z");
const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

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

// O `created_at` do setor é o `now()` do banco: dois setores seguidos podem empatar. O snapshot desempata
// pelo id, mas o teste de ordem precisa de uma ordem de criação sem dúvida.
async function sectorsInOrder(...names: string[]) {
  const created: { id: string; name: string }[] = [];
  for (const [index, name] of names.entries()) {
    const row = await insertSector(db, name);
    await db
      .update(sector)
      .set({
        createdAt: new Date(NOW.getTime() - (names.length - index) * DAY_MS),
      })
      .where(eq(sector.id, row.id));
    created.push(row);
  }
  return created;
}

describe("loadValidationSnapshot", () => {
  it("banco vazio: sem setor e sem destino", async () => {
    expect(await loadValidationSnapshot(db)).toEqual({
      sectors: [],
      destinationCount: 0,
    });
  });

  it("conta turnos e itens ATIVOS por setor, e destinos ativos", async () => {
    const [uld, carga] = await sectorsInOrder("ULD", "Carga");
    if (!uld || !carga) throw new Error("fixture");
    await insertShift(db, { sectorId: uld.id });
    await insertShift(db, { sectorId: uld.id });
    await insertShift(db, { sectorId: uld.id, active: false });
    await insertItem(db, { sectorId: uld.id });
    await insertItem(db, { sectorId: carga.id, active: false });
    await insertDestination(db);
    await insertDestination(db);
    await insertDestination(db, { active: false });

    expect(await loadValidationSnapshot(db)).toEqual({
      sectors: [
        { id: uld.id, name: "ULD", shiftCount: 2, itemCount: 1 },
        { id: carga.id, name: "Carga", shiftCount: 0, itemCount: 0 },
      ],
      destinationCount: 2,
    });
  });

  it("setor inativo fica de fora, com o que ele tem", async () => {
    const [uld, velho] = await sectorsInOrder("ULD", "Velho");
    if (!uld || !velho) throw new Error("fixture");
    await insertShift(db, { sectorId: velho.id });
    await deactivateSector(db, velho.id);

    const snapshot = await loadValidationSnapshot(db);

    expect(snapshot.sectors.map((row) => row.name)).toEqual(["ULD"]);
  });

  it("os números de um setor não vazam para o outro (a subconsulta é por setor)", async () => {
    const [uld, carga] = await sectorsInOrder("ULD", "Carga");
    if (!uld || !carga) throw new Error("fixture");
    for (let i = 0; i < 3; i++) await insertItem(db, { sectorId: uld.id });
    await insertShift(db, { sectorId: carga.id });

    const { sectors } = await loadValidationSnapshot(db);

    expect(sectors.find((row) => row.name === "ULD")).toMatchObject({
      shiftCount: 0,
      itemCount: 3,
    });
    expect(sectors.find((row) => row.name === "Carga")).toMatchObject({
      shiftCount: 1,
      itemCount: 0,
    });
  });

  it("alimenta as pendências e a etapa inicial como a tela espera", async () => {
    const [uld] = await sectorsInOrder("ULD");
    if (!uld) throw new Error("fixture");
    await insertShift(db, { sectorId: uld.id });

    const snapshot = await loadValidationSnapshot(db);

    expect(setupPendings(snapshot).map((pending) => pending.step)).toEqual([
      "itens",
      "destinos",
    ]);
    expect(initialStep(snapshot)).toBe("itens");
  });
});

describe("loadSetupSnapshot", () => {
  it("banco vazio: tudo vazio, a cor sugerida é a primeira da paleta e nada foi cortado", async () => {
    const snapshot = await loadSetupSnapshot(db, NOW);

    expect(snapshot).toEqual({
      sectors: [],
      shifts: [],
      items: [],
      destinations: [],
      destinationCount: 0,
      invites: [],
      inviteCount: 0,
      suggestedColor: "lilac",
      truncated: {
        shifts: false,
        items: false,
        destinations: false,
        invites: false,
      },
    });
  });

  it("setores em ordem de criação, com cor e contagens", async () => {
    const [uld, carga] = await sectorsInOrder("ULD", "Carga");
    if (!uld || !carga) throw new Error("fixture");
    await db
      .update(sector)
      .set({ color: "sky" })
      .where(eq(sector.id, carga.id));
    await insertShift(db, { sectorId: carga.id });
    await insertItem(db, { sectorId: carga.id });
    await insertItem(db, { sectorId: carga.id });

    const { sectors } = await loadSetupSnapshot(db, NOW);

    expect(sectors).toEqual([
      {
        id: uld.id,
        name: "ULD",
        color: "lilac",
        shiftCount: 0,
        itemCount: 0,
      },
      {
        id: carga.id,
        name: "Carga",
        color: "sky",
        shiftCount: 1,
        itemCount: 2,
      },
    ]);
  });

  it("turnos: por setor (na ordem dos setores), na ordem da lista, com a hora em HH:mm", async () => {
    const [uld, carga] = await sectorsInOrder("ULD", "Carga");
    if (!uld || !carga) throw new Error("fixture");
    await insertShift(db, {
      sectorId: carga.id,
      name: "Único",
      startsAt: "07:30",
      endsAt: "15:30",
    });
    await insertShift(db, {
      sectorId: uld.id,
      name: "Noite",
      startsAt: "22:00",
      endsAt: "06:00",
      sortOrder: 2,
    });
    await insertShift(db, {
      sectorId: uld.id,
      name: "Manhã",
      startsAt: "06:00",
      endsAt: "14:00",
      sortOrder: 1,
    });

    const { shifts } = await loadSetupSnapshot(db, NOW);

    expect(
      shifts.map((row) => [row.sectorId, row.name, row.startsAt, row.endsAt]),
    ).toEqual([
      [uld.id, "Manhã", "06:00", "14:00"],
      [uld.id, "Noite", "22:00", "06:00"],
      [carga.id, "Único", "07:30", "15:30"],
    ]);
    expect(shifts.map((row) => row.sortOrder)).toEqual([1, 2, 1]);
  });

  it("itens: por setor, na ordem da lista, com unidade e tipo", async () => {
    const [uld] = await sectorsInOrder("ULD");
    if (!uld) throw new Error("fixture");
    await insertItem(db, {
      sectorId: uld.id,
      name: "Fita",
      unit: "rolo",
      kind: "stock",
      sortOrder: 2,
    });
    await insertItem(db, {
      sectorId: uld.id,
      name: "Rede",
      unit: "unidade",
      kind: "control",
      sortOrder: 1,
    });

    const { items } = await loadSetupSnapshot(db, NOW);

    expect(items.map((row) => [row.name, row.unit, row.kind])).toEqual([
      ["Rede", "unidade", "control"],
      ["Fita", "rolo", "stock"],
    ]);
  });

  it("só o ativo entra: turno e item inativos, setor inativo (com tudo dele) e destino inativo ficam de fora", async () => {
    const [uld, velho] = await sectorsInOrder("ULD", "Velho");
    if (!uld || !velho) throw new Error("fixture");
    await insertShift(db, { sectorId: uld.id, name: "Ativo" });
    await insertShift(db, { sectorId: uld.id, name: "Inativo", active: false });
    await insertItem(db, { sectorId: uld.id, name: "Ativo" });
    await insertItem(db, { sectorId: uld.id, name: "Inativo", active: false });
    await insertShift(db, { sectorId: velho.id });
    await insertItem(db, { sectorId: velho.id });
    await deactivateSector(db, velho.id);
    await insertDestination(db, { name: "Ativo" });
    await insertDestination(db, { name: "Inativo", active: false });

    const snapshot = await loadSetupSnapshot(db, NOW);

    expect(snapshot.sectors.map((row) => row.name)).toEqual(["ULD"]);
    expect(snapshot.shifts.map((row) => row.name)).toEqual(["Ativo"]);
    expect(snapshot.items.map((row) => row.name)).toEqual(["Ativo"]);
    expect(snapshot.destinations.map((row) => row.name)).toEqual(["Ativo"]);
    expect(snapshot.destinationCount).toBe(1);
  });

  it("destinos em ordem de criação, com a contagem exata", async () => {
    await insertDestination(db, {
      name: "Manutenção",
      createdAt: new Date(NOW.getTime() - 2 * DAY_MS),
    });
    await insertDestination(db, {
      name: "Almoxarifado",
      createdAt: new Date(NOW.getTime() - DAY_MS),
    });

    const { destinations, destinationCount } = await loadSetupSnapshot(db, NOW);

    expect(destinations.map((row) => row.name)).toEqual([
      "Manutenção",
      "Almoxarifado",
    ]);
    expect(destinationCount).toBe(2);
  });

  it("cor sugerida: a primeira da paleta que nenhum setor ATIVO usa", async () => {
    const [uld, velho] = await sectorsInOrder("ULD", "Velho");
    if (!uld || !velho) throw new Error("fixture");
    await db
      .update(sector)
      .set({ color: "lilac" })
      .where(eq(sector.id, uld.id));
    await db
      .update(sector)
      .set({ color: "peach" })
      .where(eq(sector.id, velho.id));
    await deactivateSector(db, velho.id);

    expect((await loadSetupSnapshot(db, NOW)).suggestedColor).toBe("peach");
  });

  it("convites pendentes: do mais novo ao mais antigo, só o que vale, sem o link", async () => {
    const [uld] = await sectorsInOrder("ULD");
    if (!uld) throw new Error("fixture");
    const older = await insertInvite(db, {
      role: "operator",
      sectorId: uld.id,
      inviteeLabel: "Ana Teste",
      now: NOW,
      createdAt: new Date(NOW.getTime() - 10 * MINUTE_MS),
    });
    const newer = await insertInvite(db, {
      role: "admin",
      inviteeLabel: "Bruno Teste",
      now: NOW,
      createdAt: new Date(NOW.getTime() - MINUTE_MS),
    });
    await insertInvite(db, {
      role: "operator",
      sectorId: uld.id,
      now: NOW,
      cancelledAt: NOW,
    });
    await insertInvite(db, {
      role: "operator",
      sectorId: uld.id,
      now: NOW,
      expiresAt: new Date(NOW.getTime() - MINUTE_MS),
    });
    await insertInvite(db, {
      role: "operator",
      sectorId: uld.id,
      now: NOW,
      usedAt: NOW,
    });

    const { invites, inviteCount, truncated } = await loadSetupSnapshot(
      db,
      NOW,
    );

    expect(invites.map((row) => row.id)).toEqual([newer.id, older.id]);
    expect(inviteCount).toBe(2);
    expect(truncated.invites).toBe(false);
    expect(invites[1]).toMatchObject({
      inviteeLabel: "Ana Teste",
      role: "operator",
      sectorName: "ULD",
      sectorColor: "lilac",
    });
    expect(invites[0]).toMatchObject({
      inviteeLabel: "Bruno Teste",
      role: "admin",
      sectorName: null,
      sectorColor: null,
    });
    // O banco guarda só o hash: nada que lembre o token ou o link sai no snapshot.
    expect(JSON.stringify(invites)).not.toMatch(/token|url|hash/i);
  });

  it("mais convites que a página: o total é exato e a lista diz que foi cortada", async () => {
    for (let i = 0; i < PAGE_SIZE + 3; i++) {
      await insertInvite(db, {
        role: "admin",
        now: NOW,
        createdAt: new Date(NOW.getTime() - i * MINUTE_MS),
      });
    }

    const { invites, inviteCount, truncated } = await loadSetupSnapshot(
      db,
      NOW,
    );

    expect(invites).toHaveLength(PAGE_SIZE);
    expect(inviteCount).toBe(PAGE_SIZE + 3);
    expect(truncated.invites).toBe(true);
  });

  it("exatamente no teto de convites não é corte", async () => {
    for (let i = 0; i < PAGE_SIZE; i++) {
      await insertInvite(db, { role: "admin", now: NOW });
    }

    const { invites, truncated } = await loadSetupSnapshot(db, NOW);

    expect(invites).toHaveLength(PAGE_SIZE);
    expect(truncated.invites).toBe(false);
  });

  it("destinos acima do teto: a lista corta no teto, a contagem segue exata e `truncated` avisa", async () => {
    const total = SETUP_LIST_LIMITS.destinations + 5;
    await db.insert(destination).values(
      Array.from({ length: total }, (_, i) => ({
        name: `Destino ${String(i).padStart(4, "0")}`,
      })),
    );

    const snapshot = await loadSetupSnapshot(db, NOW);

    expect(snapshot.destinations).toHaveLength(SETUP_LIST_LIMITS.destinations);
    expect(snapshot.destinationCount).toBe(total);
    expect(snapshot.truncated.destinations).toBe(true);
  });

  it("exatamente no teto de destinos não é corte", async () => {
    await db.insert(destination).values(
      Array.from({ length: SETUP_LIST_LIMITS.destinations }, (_, i) => ({
        name: `Destino ${String(i).padStart(4, "0")}`,
      })),
    );

    const snapshot = await loadSetupSnapshot(db, NOW);

    expect(snapshot.destinations).toHaveLength(SETUP_LIST_LIMITS.destinations);
    expect(snapshot.truncated.destinations).toBe(false);
  });

  it("turnos acima do teto: corta no teto, e a contagem do setor (SQL) continua exata", async () => {
    const [uld] = await sectorsInOrder("ULD");
    if (!uld) throw new Error("fixture");
    const total = SETUP_LIST_LIMITS.shifts + 4;
    await db.insert(shift).values(
      Array.from({ length: total }, (_, i) => ({
        sectorId: uld.id,
        name: `Turno ${i + 1}`,
        startsAt: "06:00",
        endsAt: "07:00",
        sortOrder: i + 1,
      })),
    );

    const snapshot = await loadSetupSnapshot(db, NOW);

    expect(snapshot.shifts).toHaveLength(SETUP_LIST_LIMITS.shifts);
    expect(snapshot.truncated.shifts).toBe(true);
    expect(snapshot.sectors[0]?.shiftCount).toBe(total);
    // O corte é pelo fim da lista: o primeiro turno está, o último não.
    expect(snapshot.shifts[0]?.name).toBe("Turno 1");
    expect(snapshot.shifts.at(-1)?.name).toBe(
      `Turno ${SETUP_LIST_LIMITS.shifts}`,
    );
  });

  it("itens acima do teto: corta no teto e avisa; com um a menos não avisa", async () => {
    const [uld] = await sectorsInOrder("ULD");
    if (!uld) throw new Error("fixture");
    const rows = (count: number) =>
      Array.from({ length: count }, (_, i) => ({
        sectorId: uld.id,
        name: `Item ${i + 1}`,
        unit: "unidade",
        kind: "control" as const,
        sortOrder: i + 1,
      }));
    await db.insert(item).values(rows(SETUP_LIST_LIMITS.items));

    const atLimit = await loadSetupSnapshot(db, NOW);
    expect(atLimit.items).toHaveLength(SETUP_LIST_LIMITS.items);
    expect(atLimit.truncated.items).toBe(false);

    await insertItem(db, { sectorId: uld.id, name: "Um a mais" });

    const over = await loadSetupSnapshot(db, NOW);
    expect(over.items).toHaveLength(SETUP_LIST_LIMITS.items);
    expect(over.truncated.items).toBe(true);
    expect(over.sectors[0]?.itemCount).toBe(SETUP_LIST_LIMITS.items + 1);
  });

  it("a parte de validação do snapshot completo é a mesma do `loadValidationSnapshot`", async () => {
    const [uld, carga] = await sectorsInOrder("ULD", "Carga");
    if (!uld || !carga) throw new Error("fixture");
    await insertShift(db, { sectorId: uld.id });
    await insertItem(db, { sectorId: carga.id });
    await insertDestination(db);

    const full = await loadSetupSnapshot(db, NOW);
    const validation = await loadValidationSnapshot(db);

    expect(setupPendings(full)).toEqual(setupPendings(validation));
    expect(initialStep(full)).toBe(initialStep(validation));
  });
});
