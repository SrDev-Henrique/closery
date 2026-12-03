import type { PGlite } from "@electric-sql/pglite";
import { and, eq, isNull } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { passkey, user } from "@/db/schema/auth";
import { destination, item, shift } from "@/db/schema/catalog";
import { sector } from "@/db/schema/sectors";
import { listDestinations } from "@/features/admin/destinations";
import { getAdminHubExtras } from "@/features/admin/hub";
import { listItems } from "@/features/admin/items";
import { NAME_MAX_LENGTH } from "@/features/admin/names";
import { getAdminOverviewCounts } from "@/features/admin/overview";
import { PAGE_SIZE } from "@/features/admin/pagination";
import { listPeople } from "@/features/admin/people";
import { listActiveSectors, listSectors } from "@/features/admin/sectors";
import { listShifts } from "@/features/admin/shifts";
import { listPendingInvites } from "@/features/admin/teamInvites";
import { SECTOR_COLORS } from "@/features/sectors/colors";

import { STATES, seedState } from "../../scripts/visual/seed/states/index";
import type { WorldFile } from "../../scripts/visual/seed/world";
import {
  TWEAKS_TEXTS,
  VISUAL_PEOPLE,
  VISUAL_SECTORS,
} from "../../scripts/visual/vocabulary.mjs";
import { createTestDb, resetDb, type TestDb } from "../db";
import { NOW, setupWorld, worldSnapshot } from "./cadastrosWorld";

// Os estados `<tela>:vazio` e `<tela>:cheio` das telas de cadastro e da Conta (o painel de Tweaks do app
// visual), no PGlite dos testes. Cada tela é lida pelas MESMAS consultas que a página usa, então "vazio" e
// "cheio" são o que a tela mostra, não o que a tabela guarda.

const SCREENS = [
  "destinos",
  "setores",
  "turnos",
  "itens",
  "equipe",
  "administracao",
  "conta",
] as const;
const BASE_SECTOR_NAMES = VISUAL_SECTORS.map((entry) => entry.name);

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

const apply = (name: string) => seedState(db, name, { now: NOW });
const sectorId = (name: string) => {
  const id = world.sectors[name];
  if (!id) throw new Error(`teste: o setor ${name} não existe`);
  return id;
};
const lengths = (names: string[]) => names.map((name) => [...name].length);

describe("registro", () => {
  it("os 14 estados novos existem em STATES, com o prefixo da tela", () => {
    for (const screen of SCREENS) {
      for (const kind of ["vazio", "cheio"]) {
        expect(Object.keys(STATES)).toContain(`${screen}:${kind}`);
      }
    }
  });
});

describe("vazio: a lista de cada tela sem linhas", () => {
  it("destinos:vazio não deixa nenhum destino", async () => {
    await apply("destinos:vazio");
    const page = await listDestinations(db, { page: 1 });
    expect(page.total).toBe(0);
    expect(page.rows).toEqual([]);
  });

  it("setores:vazio deixa todos os setores desativados (as pessoas moram neles): nenhum ativo e a tela mostra o vazio", async () => {
    const file = await apply("setores:vazio");
    const page = await listSectors(db, { page: 1 }, NOW);
    expect(page.rows.filter((row) => row.active)).toEqual([]);
    expect(await listActiveSectors(db)).toEqual([]);
    // Os quatro do mundo ficam, com o mesmo id (o seedState procura os setores antes de zerar).
    expect(page.rows.map((row) => row.name).sort()).toEqual(
      [...BASE_SECTOR_NAMES].sort(),
    );
    expect(file.sectors).toEqual(world.sectors);
    expect(await db.$count(user)).toBe(4);
  });

  it("turnos:vazio não deixa turno em nenhum setor", async () => {
    await apply("turnos:vazio");
    for (const name of BASE_SECTOR_NAMES) {
      const page = await listShifts(db, { sectorId: sectorId(name), page: 1 });
      expect(page.total, name).toBe(0);
      expect(page.rows, name).toEqual([]);
    }
    expect(await db.$count(shift)).toBe(0);
  });

  it("itens:vazio não deixa item em nenhum setor", async () => {
    await apply("itens:vazio");
    for (const name of BASE_SECTOR_NAMES) {
      const page = await listItems(db, { sectorId: sectorId(name), page: 1 });
      expect(page.total, name).toBe(0);
      expect(page.rows, name).toEqual([]);
    }
    expect(await db.$count(item)).toBe(0);
  });

  it("equipe:vazio não deixa convite pendente e fica só com as quatro pessoas do mundo", async () => {
    await apply("equipe:vazio");
    const invites = await listPendingInvites(db, { page: 1 }, NOW);
    expect(invites.total).toBe(0);
    expect(invites.rows).toEqual([]);
    const people = await listPeople(db, { page: 1 });
    expect(people.total).toBe(4);
    expect(people.rows.every((row) => row.active)).toBe(true);
  });

  it("administracao:vazio é o primeiro acesso: só a Ana ativa e todas as contagens do hub em zero", async () => {
    await apply("administracao:vazio");
    expect(await getAdminOverviewCounts(db, NOW)).toEqual({
      sectors: 0,
      shifts: 0,
      items: 0,
      destinations: 0,
      people: 1,
      pendingInvites: 0,
    });
    const hub = await getAdminHubExtras(db);
    expect(hub.sectorColors).toEqual([]);
    expect(hub.teamIds).toHaveLength(1);
  });

  it("conta:vazio não deixa passkey", async () => {
    await apply("conta:cheio");
    expect(await db.$count(passkey)).toBeGreaterThan(0);
    await apply("conta:vazio");
    expect(await db.$count(passkey)).toBe(0);
  });
});

describe("cheio: mais de uma página, nomes de todos os tamanhos e inativos no meio", () => {
  it("destinos:cheio: 68 destinos, 50 na primeira página (os ativos), os inativos no fim e os cinco do mundo", async () => {
    await apply("destinos:cheio");
    const first = await listDestinations(db, { page: 1 });
    const second = await listDestinations(db, { page: 2 });
    expect(first.total).toBe(5 + TWEAKS_TEXTS.destinations.length);
    expect(first.pageCount).toBe(2);
    expect(first.rows).toHaveLength(PAGE_SIZE);
    expect(second.rows).toHaveLength(first.total - PAGE_SIZE);
    expect(first.rows.every((row) => row.active)).toBe(true);
    expect(second.rows.some((row) => !row.active)).toBe(true);
    const names = [...first.rows, ...second.rows].map((row) => row.name);
    expect(names).toContain("Doca Norte");
    expect(new Set(names.map((name) => name.toLowerCase())).size).toBe(
      names.length,
    );
    const sizes = lengths(names);
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeGreaterThanOrEqual(25);
    expect(Math.max(...sizes)).toBeLessThanOrEqual(NAME_MAX_LENGTH);
  });

  it("setores:cheio: 58 setores nas cinco cores, 50 ativos na primeira página, os desativados na segunda, com pessoas e convites nos cartões", async () => {
    await apply("setores:cheio");
    const first = await listSectors(db, { page: 1 }, NOW);
    const second = await listSectors(db, { page: 2 }, NOW);
    expect(first.total).toBe(4 + TWEAKS_TEXTS.sectors.length);
    expect(first.pageCount).toBe(2);
    expect(first.rows).toHaveLength(PAGE_SIZE);
    expect(first.rows.every((row) => row.active)).toBe(true);
    expect(second.rows.some((row) => !row.active)).toBe(true);
    const rows = [...first.rows, ...second.rows];
    expect(new Set(rows.map((row) => row.color))).toEqual(
      new Set(SECTOR_COLORS),
    );
    expect(rows.some((row) => row.activePeople > 0)).toBe(true);
    expect(rows.some((row) => row.pendingInvites > 0)).toBe(true);
    // Setor desativado nunca tem gente: a tela bloquearia a desativação.
    for (const row of rows.filter((entry) => !entry.active)) {
      expect(row.activePeople, row.name).toBe(0);
      expect(row.pendingInvites, row.name).toBe(0);
    }
    const sizes = lengths(rows.map((row) => row.name));
    expect(Math.max(...sizes)).toBeLessThanOrEqual(NAME_MAX_LENGTH);
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeGreaterThanOrEqual(25);
  });

  it("turnos:cheio: mais de uma página em cada setor, com inativos, avisos de sobreposição e turno que passa da meia-noite", async () => {
    await apply("turnos:cheio");
    for (const name of BASE_SECTOR_NAMES) {
      const first = await listShifts(db, { sectorId: sectorId(name), page: 1 });
      const second = await listShifts(db, {
        sectorId: sectorId(name),
        page: 2,
      });
      expect(first.total, name).toBe(3 + TWEAKS_TEXTS.shifts.length);
      expect(first.pageCount, name).toBe(2);
      expect(first.rows, name).toHaveLength(PAGE_SIZE);
      const rows = [...first.rows, ...second.rows];
      expect(
        rows.some((row) => !row.active),
        name,
      ).toBe(true);
      expect(
        rows.some((row) => row.overlaps.length > 0),
        name,
      ).toBe(true);
      expect(
        rows.some((row) => row.crossesMidnight),
        name,
      ).toBe(true);
      expect(new Set(rows.map((row) => row.name.toLowerCase())).size).toBe(
        rows.length,
      );
      // A ordem da lista é a de sortOrder, sem buraco nem repetição.
      expect(rows.map((row) => row.sortOrder)).toEqual(
        rows.map((_, index) => index + 1),
      );
    }
  });

  it("itens:cheio: mais de uma página em cada setor, estoque e controle, unidades da lista e de texto livre, inativos", async () => {
    await apply("itens:cheio");
    for (const name of BASE_SECTOR_NAMES) {
      const first = await listItems(db, { sectorId: sectorId(name), page: 1 });
      const second = await listItems(db, { sectorId: sectorId(name), page: 2 });
      expect(first.total, name).toBeGreaterThan(PAGE_SIZE);
      expect(first.pageCount, name).toBe(2);
      expect(first.rows, name).toHaveLength(PAGE_SIZE);
      const rows = [...first.rows, ...second.rows];
      expect(new Set(rows.map((row) => row.kind)), name).toEqual(
        new Set(["control", "stock"]),
      );
      expect(
        rows.some((row) => !row.active),
        name,
      ).toBe(true);
      expect(new Set(rows.map((row) => row.unit)).size, name).toBeGreaterThan(
        5,
      );
      expect(Math.max(...lengths(rows.map((row) => row.unit)))).toBe(20);
      expect(rows.map((row) => row.sortOrder)).toEqual(
        rows.map((_, index) => index + 1),
      );
    }
  });

  it("equipe:cheio: 62 pessoas (admins, operadores, desativadas) e 57 convites pendentes, em duas páginas cada", async () => {
    await apply("equipe:cheio");
    const people = await listPeople(db, { page: 1 });
    const morePeople = await listPeople(db, { page: 2 });
    expect(people.total).toBe(4 + TWEAKS_TEXTS.people.length);
    expect(people.pageCount).toBe(2);
    expect(people.rows).toHaveLength(PAGE_SIZE);
    const all = [...people.rows, ...morePeople.rows];
    expect(all.some((row) => !row.active)).toBe(true);
    expect(new Set(all.map((row) => row.role))).toEqual(
      new Set(["admin", "operator"]),
    );
    expect(all.filter((row) => row.role === "admin" && !row.active)).toEqual(
      [],
    );
    expect(new Set(all.map((row) => row.email)).size).toBe(all.length);
    const sectorNames = new Set(
      all.flatMap((row) => (row.sectorName ? [row.sectorName] : [])),
    );
    expect(sectorNames).toEqual(new Set(BASE_SECTOR_NAMES));

    const invites = await listPendingInvites(db, { page: 1 }, NOW);
    const moreInvites = await listPendingInvites(db, { page: 2 }, NOW);
    expect(invites.total).toBe(57);
    expect(invites.pageCount).toBe(2);
    expect(invites.rows).toHaveLength(PAGE_SIZE);
    expect(moreInvites.rows).toHaveLength(7);
    const pending = [...invites.rows, ...moreInvites.rows];
    expect(pending.some((row) => row.inviteeLabel === null)).toBe(true);
    expect(pending.some((row) => row.role === "admin")).toBe(true);
    expect(
      pending.every((row) => row.inviterName === VISUAL_PEOPLE.ana.name),
    ).toBe(true);
    for (const row of pending) {
      expect(row.expiresAt.getTime()).toBeGreaterThan(NOW.getTime());
    }
  });

  it("administracao:cheio: contagens de três dígitos, convites pendentes e o resto do hub cheio", async () => {
    await apply("administracao:cheio");
    const counts = await getAdminOverviewCounts(db, NOW);
    expect(counts.sectors).toBe(4 + 24 - 3);
    expect(counts.shifts).toBeGreaterThan(100);
    expect(counts.items).toBeGreaterThan(100);
    expect(counts.destinations).toBeGreaterThan(50);
    expect(counts.people).toBeGreaterThan(50);
    expect(counts.pendingInvites).toBe(30);
    const hub = await getAdminHubExtras(db);
    expect(hub.teamIds).toHaveLength(6);
    expect(hub.sectorColors).toHaveLength(counts.sectors);
  });

  it("conta:cheio: nove passkeys da Ana, uma sem nome, as outras de comprimentos bem diferentes", async () => {
    await apply("conta:cheio");
    const [ana] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, VISUAL_PEOPLE.ana.email));
    const rows = await db
      .select()
      .from(passkey)
      .where(eq(passkey.userId, ana?.id ?? ""));
    expect(rows).toHaveLength(9);
    expect(rows.filter((row) => row.name === null)).toHaveLength(1);
    const names = rows.flatMap((row) => (row.name ? [row.name] : []));
    expect(new Set(names).size).toBe(names.length);
    const sizes = lengths(names);
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeGreaterThanOrEqual(30);
    const days = rows.flatMap((row) =>
      row.createdAt ? [row.createdAt.toISOString().slice(0, 10)] : [],
    );
    expect(new Set(days).size).toBe(rows.length);
    for (const row of rows) {
      expect(row.createdAt?.getTime()).toBeLessThan(NOW.getTime());
    }
  });
});

describe("nenhum estado deixa nada para o próximo (a regra central)", () => {
  // Um mundo novo por sequência: o retrato por chave natural de "só o estado antigo" é o alvo.
  async function applyAll(names: string[]) {
    await resetDb(client);
    world = await setupWorld(db);
    let last: Awaited<ReturnType<typeof apply>> | undefined;
    for (const name of names) last = await apply(name);
    return { snapshot: await worldSnapshot(db), file: last };
  }

  async function alone(old: string) {
    return (await applyAll([old])).snapshot;
  }

  it.each(
    SCREENS,
  )("%s: cheio, vazio, cheio e depois o estado antigo dá o mesmo banco que o estado antigo sozinho", async (screen) => {
    const target = await alone("inicio:admin");
    const sequence = [
      `${screen}:cheio`,
      `${screen}:vazio`,
      `${screen}:cheio`,
      "inicio:admin",
    ];
    const { snapshot, file } = await applyAll(sequence);
    expect(snapshot).toEqual(target);
    // Os ids que as outras ferramentas leem (state.json) são os do mundo base.
    expect(file?.sectors).toEqual(world.sectors);
  });

  it.each(
    SCREENS,
  )("%s: terminar em vazio e depois o estado antigo também deixa o mundo como estava", async (screen) => {
    const target = await alone("inicio:admin");
    expect(
      (await applyAll([`${screen}:vazio`, "inicio:admin"])).snapshot,
    ).toEqual(target);
    expect(
      (await applyAll([`${screen}:cheio`, `${screen}:vazio`, "inicio:admin"]))
        .snapshot,
    ).toEqual(target);
  });

  it("os 14 em fila (e ao contrário) e depois um estado com histórico (geral:rico) dão o mesmo banco que ele sozinho", async () => {
    const target = await alone("geral:rico");
    const all = SCREENS.flatMap((screen) => [
      `${screen}:cheio`,
      `${screen}:vazio`,
    ]);
    expect((await applyAll([...all, "geral:rico"])).snapshot).toEqual(target);
    expect(
      (await applyAll([...[...all].reverse(), "geral:rico"])).snapshot,
    ).toEqual(target);
  });

  it("o mesmo estado duas vezes seguidas não quebra nem dobra (ids fixos das pessoas e passkeys de fora)", async () => {
    for (const name of ["equipe:cheio", "conta:cheio", "setores:cheio"]) {
      await apply(name);
      const once = await worldSnapshot(db);
      await apply(name);
      expect(await worldSnapshot(db), name).toEqual(once);
    }
  });

  it("depois de cada vazio, o estado seguinte reencontra o que ele apagou: turnos, itens e destinos do mundo", async () => {
    for (const screen of ["turnos", "itens", "destinos"]) {
      await apply(`${screen}:vazio`);
      await apply("inicio:admin");
      expect(await db.$count(shift), screen).toBe(12);
      expect(await db.$count(item), screen).toBe(9);
      expect(await db.$count(destination), screen).toBe(5);
    }
  });

  it("depois de setores:vazio e de administracao:vazio os setores, as pessoas e os destinos voltam ativos", async () => {
    for (const screen of ["setores", "administracao"]) {
      await apply(`${screen}:vazio`);
      await apply("inicio:admin");
      expect(await db.$count(sector, eq(sector.active, false)), screen).toBe(0);
      expect(
        await db.$count(destination, eq(destination.active, false)),
        screen,
      ).toBe(0);
      expect(
        await db.$count(user, and(isNull(user.deactivatedAt))),
        screen,
      ).toBe(4);
    }
  });
});
