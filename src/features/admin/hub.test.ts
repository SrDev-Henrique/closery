import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createTestDb, resetDb, type TestDb } from "../../../test/db";
import { insertSector, insertUser } from "../../../test/fixtures";
import { getAdminHubExtras } from "./hub";
import { HUB_TEAM_AVATARS } from "./hubLimits";

const NOW = new Date("2026-11-21T12:00:00.000Z");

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

describe("getAdminHubExtras", () => {
  it("banco vazio: nenhuma cor e nenhuma pessoa, sem erro", async () => {
    expect(await getAdminHubExtras(db)).toEqual({
      sectorColors: [],
      teamIds: [],
    });
  });

  it("uma pessoa: só o id dela, e os dois limites declarados", async () => {
    const ana = await insertUser(db, {
      role: "admin",
      sectorId: null,
      name: "Ana Teste",
    });

    const extras = await getAdminHubExtras(db);

    expect(extras.teamIds).toEqual([ana.id]);
    expect(HUB_TEAM_AVATARS).toBe(6);
  });

  it("mais de 6 pessoas ativas: devolve só as 6 primeiras, na ordem do nome", async () => {
    const names = [
      "Pessoa H Teste",
      "Ana Teste",
      "Pessoa G Teste",
      "Bruno Teste",
      "Pessoa F Teste",
      "Carla Teste",
      "Diego Teste",
      "Pessoa E Teste",
    ];
    const created: Record<string, string> = {};
    for (const name of names) {
      const row = await insertUser(db, {
        role: "admin",
        sectorId: null,
        name,
      });
      created[name] = row.id;
    }

    const extras = await getAdminHubExtras(db);

    expect(extras.teamIds).toEqual(
      [
        "Ana Teste",
        "Bruno Teste",
        "Carla Teste",
        "Diego Teste",
        "Pessoa E Teste",
        "Pessoa F Teste",
      ].map((name) => created[name]),
    );
  });

  it("pessoa desativada não entra, nem ocupa uma das 6 vagas (mesmo vindo antes na ordem do nome)", async () => {
    await insertUser(db, {
      role: "admin",
      sectorId: null,
      name: "Aaa Teste",
      deactivatedAt: NOW,
    });
    const active: string[] = [];
    for (const name of [
      "Ana Teste",
      "Bruno Teste",
      "Carla Teste",
      "Diego Teste",
      "Pessoa E Teste",
      "Pessoa F Teste",
    ]) {
      const row = await insertUser(db, { role: "admin", sectorId: null, name });
      active.push(row.id);
    }

    const extras = await getAdminHubExtras(db);

    expect(extras.teamIds).toEqual(active);
  });

  it("a ordem é pelo nome sem diferença de caixa (minúscula não vai para o fim)", async () => {
    const lower = await insertUser(db, {
      role: "admin",
      sectorId: null,
      name: "ana Teste",
    });
    const upper = await insertUser(db, {
      role: "admin",
      sectorId: null,
      name: "Bruno Teste",
    });

    const extras = await getAdminHubExtras(db);

    expect(extras.teamIds).toEqual([lower.id, upper.id]);
  });

  it("cores dos setores ativos, na ordem do nome; setor inativo não entra e cor repetida aparece repetida", async () => {
    await insertSector(db, "Rampa", { color: "green" });
    await insertSector(db, "Carga", { color: "peach" });
    await insertSector(db, "ULD", { color: "lilac" });
    await insertSector(db, "Antigo", { color: "pink", active: false });
    await insertSector(db, "Operações", { color: "peach" });

    const extras = await getAdminHubExtras(db);

    // Carga, Operações, Rampa, ULD.
    expect(extras.sectorColors).toEqual(["peach", "peach", "green", "lilac"]);
  });

  it("só setores inativos: nenhuma cor", async () => {
    await insertSector(db, "Antigo", { color: "sky", active: false });

    expect((await getAdminHubExtras(db)).sectorColors).toEqual([]);
  });
});
