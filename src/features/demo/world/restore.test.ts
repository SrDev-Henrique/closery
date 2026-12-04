import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import * as schema from "@/db/schema";
import {
  account,
  passkey,
  rateLimit,
  session,
  user,
  verification,
} from "@/db/schema/auth";
import { destination, item, shift } from "@/db/schema/catalog";
import { handover } from "@/db/schema/handovers";
import { invite } from "@/db/schema/invites";
import { request, requestComment } from "@/db/schema/requests";
import { sector } from "@/db/schema/sectors";
import { DEMO_VISITOR_EMAIL } from "@/features/demo/constants";
import { spDate } from "../../../../test/clock";
import { createTestDb, resetDb, type TestDb } from "../../../../test/db";
import {
  insertDestination,
  insertHandover,
  insertHandoverItem,
  insertInvite,
  insertItem,
  insertRequest,
  insertSector,
  insertSession,
  insertShift,
  insertUser,
} from "../../../../test/fixtures";
import { MIGRATIONS, migratedTo } from "../../../../test/migrations";
import { DEMO_SECTORS } from "./catalog";
import { planHandovers } from "./handovers";
import { demoSectorId } from "./ids";
import { DEMO_PEOPLE, DEMO_VISITOR, demoEmailOf } from "./people";
import { planRequests } from "./requests";
import { resetDemoWorld } from "./reset";
import { restoreDemoWorld } from "./restore";

const NOW_A = spDate("2026-12-03", "15:30");
const NOW_B = spDate("2026-12-10", "03:10");
const HASH_A = "scrypt-hash-do-visitante-a";
const HASH_B = "scrypt-hash-do-visitante-b";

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

// Cada tabela vira o jsonb de suas linhas, em ordem estável. `exclude` tira colunas que variam sem mudar o mundo
// (`updated_at` de quem recebe um UPDATE, `seq` da identity, que nunca volta).
async function dump(
  pg: PGlite,
  tables: Readonly<
    Record<string, { order: string; exclude?: readonly string[] }>
  >,
): Promise<Record<string, unknown[]>> {
  const result: Record<string, unknown[]> = {};
  for (const [table, { order, exclude = [] }] of Object.entries(tables)) {
    const stripped = exclude.map((column) => ` - '${column}'`).join("");
    const { rows } = await pg.query<{ row: unknown }>(
      `select to_jsonb(t)${stripped} as row from "${table}" t order by ${order}`,
    );
    result[table] = rows.map((entry) => entry.row);
  }
  return result;
}

const WORLD_TABLES = {
  operation_settings: { order: "id" },
  sector: { order: "id" },
  shift: { order: "id" },
  item: { order: "id" },
  destination: { order: "id" },
  handover: { order: "id" },
  handover_item: { order: "handover_id, item_id" },
  handover_correction: { order: "id" },
  request: { order: "id" },
  request_item: { order: "request_id, item_id" },
  request_status_event: { order: "id", exclude: ["seq"] },
  request_comment: { order: "id" },
  invite: { order: "id" },
  user: { order: "id", exclude: ["updated_at"] },
  account: { order: "id", exclude: ["updated_at"] },
} as const;

const ACCOUNT_TABLES = {
  session: { order: "id" },
  account: { order: "id" },
  passkey: { order: "id" },
  verification: { order: "id" },
  rate_limit: { order: "id" },
} as const;

const SEQUENCED_TABLES = {
  ...WORLD_TABLES,
  request_status_event: { order: "id" },
  user: { order: "id" },
  account: { order: "id" },
} as const;

async function countOf(table: string): Promise<number> {
  const { rows } = await client.query<{ total: number }>(
    `select count(*)::int as total from "${table}"`,
  );
  return rows[0]?.total ?? 0;
}

// O que um visitante deixa para trás: um setor próprio (com turno e item), um destino, um operador nesse setor, um
// administrador com setor, sessões, conta de senha, passkey, verificação, limite de tentativas, e operação criada
// por eles (passagem no setor do mundo e no próprio, solicitação, convite).
async function visitorActivity() {
  const world = await db.select().from(sector);
  const uld = world.find((row) => row.name === "ULD");
  if (!uld) throw new Error("teste: o mundo não tem o ULD");
  const [uldShift] = await db
    .select()
    .from(shift)
    .where(eq(shift.sectorId, uld.id));
  if (!uldShift) throw new Error("teste: o ULD não tem turno");

  const own = await insertSector(db, "Setor do visitante");
  const ownShift = await insertShift(db, { sectorId: own.id });
  const ownItem = await insertItem(db, { sectorId: own.id, kind: "stock" });
  const ownDestination = await insertDestination(db, {
    name: "Destino do visitante",
  });
  const operator = await insertUser(db, {
    role: "operator",
    sectorId: own.id,
    name: "Visitante Operador",
    email: "operador@example.test",
    profileCompletedAt: new Date("2026-12-01T12:00:00Z"),
  });
  const admin = await insertUser(db, {
    role: "admin",
    sectorId: uld.id,
    name: "Visitante Administrador",
    email: "admin@example.test",
    profileCompletedAt: new Date("2026-12-01T12:00:00Z"),
  });
  await insertSession(db, { userId: operator.id });
  await insertSession(db, { userId: admin.id });
  await db.insert(account).values({
    id: "conta-operador",
    accountId: operator.id,
    providerId: "credential",
    userId: operator.id,
    password: "hash-do-operador",
    updatedAt: new Date("2026-12-01T12:00:00Z"),
  });
  await db.insert(passkey).values({
    id: "passkey-1",
    publicKey: "chave",
    userId: admin.id,
    credentialID: "credencial-1",
    counter: 3,
    deviceType: "singleDevice",
    backedUp: false,
  });
  await db.insert(verification).values({
    id: "verificacao-1",
    identifier: "reset-password:x",
    value: operator.id,
    expiresAt: new Date("2026-12-31T00:00:00Z"),
  });
  await db
    .insert(rateLimit)
    .values({ id: "limite-1", key: "ip|/entrar", count: 2, lastRequest: 1 });

  const ownHandover = await insertHandover(db, {
    sectorId: own.id,
    shiftId: ownShift.id,
    operationalDate: "2026-12-02",
    status: "delivered",
    deliveredBy: operator.id,
  });
  await insertHandoverItem(db, {
    handoverId: ownHandover.id,
    itemId: ownItem.id,
    quantity: 4,
    snapshot: true,
  });
  // Uma passagem num turno do mundo, em dia que o mundo não usa: some junto.
  await insertHandover(db, {
    sectorId: uld.id,
    shiftId: uldShift.id,
    operationalDate: "2026-10-01",
    status: "confirmed",
    deliveredBy: operator.id,
    confirmedBy: admin.id,
  });
  const ownRequest = await insertRequest(db, {
    sectorId: own.id,
    createdBy: operator.id,
    destinationId: ownDestination.id,
  });
  await db.insert(requestComment).values({
    requestId: ownRequest.id,
    authorId: admin.id,
    body: "Comentário do visitante",
  });
  await insertInvite(db, {
    role: "operator",
    sectorId: own.id,
    invitedBy: admin.id,
  });
  return { own, operator, admin, uld };
}

describe("restoreDemoWorld", () => {
  it("num banco vazio, cria o mundo inteiro", async () => {
    const summary = await restoreDemoWorld(db, NOW_A);
    expect(summary).toMatchObject({
      sectors: 3,
      users: 9,
      handovers: 40,
      requests: 15,
    });
    expect(await countOf("sector")).toBe(3);
    expect(await countOf("handover")).toBe(40);
    expect(await countOf("request")).toBe(15);
    expect(await countOf("user")).toBe(9);
    // O setor de passagem só existe dentro da transação.
    const names = (await db.select().from(sector)).map((row) => row.name);
    expect(names.sort()).toEqual(
      DEMO_SECTORS.map((entry) => entry.name).sort(),
    );
  });

  it("devolve a operação ao mundo inventado e mantém usuários, sessões, contas, passkeys e o resto", async () => {
    await restoreDemoWorld(db, NOW_A, { visitorPasswordHash: HASH_A });
    const { own, operator, admin, uld } = await visitorActivity();
    const accountsBefore = await dump(client, ACCOUNT_TABLES);
    const [operatorBefore] = await db
      .select()
      .from(user)
      .where(eq(user.id, operator.id));
    const [adminBefore] = await db
      .select()
      .from(user)
      .where(eq(user.id, admin.id));

    await restoreDemoWorld(db, NOW_B);

    // As contas ficam: sessões, contas de login, passkeys, verificações e limite de tentativas, linha por linha.
    expect(await dump(client, ACCOUNT_TABLES)).toEqual(accountsBefore);
    expect(await countOf("session")).toBe(2);

    // Usuário de fora: tudo igual, menos o setor (o administrador fica sem; o operador, que o banco não deixa sem
    // setor, vai para o primeiro do mundo).
    const [operatorAfter] = await db
      .select()
      .from(user)
      .where(eq(user.id, operator.id));
    const [adminAfter] = await db
      .select()
      .from(user)
      .where(eq(user.id, admin.id));
    const profileOf = (row: typeof user.$inferSelect | undefined) => ({
      name: row?.name,
      email: row?.email,
      role: row?.role,
      deactivatedAt: row?.deactivatedAt,
      avatarFace: row?.avatarFace,
      avatarBg: row?.avatarBg,
      profileCompletedAt: row?.profileCompletedAt,
    });
    expect(profileOf(operatorAfter)).toEqual(profileOf(operatorBefore));
    expect(profileOf(adminAfter)).toEqual(profileOf(adminBefore));
    expect(adminBefore?.sectorId).toBe(uld.id);
    expect(adminAfter?.sectorId).toBeNull();
    expect(operatorBefore?.sectorId).toBe(own.id);
    expect(operatorAfter?.sectorId).toBe(
      demoSectorId(DEMO_SECTORS[0]?.key ?? ""),
    );

    // A operação voltou a ser só a do mundo, para o `now` novo: nada do que o visitante criou sobrou.
    expect(await countOf("handover")).toBe(planHandovers(NOW_B).length);
    expect(await countOf("request")).toBe(
      planRequests(NOW_B, planHandovers(NOW_B)).length,
    );
    expect(await countOf("invite")).toBe(0);
    expect(await countOf("destination")).toBe(5);
    expect(await countOf("sector")).toBe(3);
    expect(await countOf("shift")).toBe(7);
    expect(await countOf("item")).toBe(15);
    const sectors = await db.select().from(sector);
    expect(sectors.map((row) => row.name)).not.toContain("Setor do visitante");
    expect(
      (await db.select().from(destination)).map((row) => row.name),
    ).not.toContain("Destino do visitante");
    const handovers = await db.select().from(handover);
    expect(handovers.every((row) => row.operationalDate !== "2026-10-01")).toBe(
      true,
    );
    expect(
      (await db.select().from(requestComment)).some(
        (row) => row.body === "Comentário do visitante",
      ),
    ).toBe(false);
    // O mundo das datas é o do `now` novo.
    const today = "2026-12-10";
    expect(
      handovers.some((row) => row.operationalDate >= "2026-12-09") &&
        handovers.every((row) => row.operationalDate <= today),
    ).toBe(true);
  });

  it("é idempotente: de novo com o mesmo `now`, o mundo é exatamente o mesmo", async () => {
    await restoreDemoWorld(db, NOW_A, { visitorPasswordHash: HASH_A });
    const first = await dump(client, WORLD_TABLES);
    await restoreDemoWorld(db, NOW_A);
    expect(await dump(client, WORLD_TABLES)).toEqual(first);
    await restoreDemoWorld(db, NOW_A);
    expect(await dump(client, WORLD_TABLES)).toEqual(first);
  });

  it("um `now` novo troca as datas, mas o mundo continua com as mesmas contagens e os mesmos ids do catálogo", async () => {
    await restoreDemoWorld(db, NOW_A);
    const sectorsBefore = (await db.select().from(sector))
      .map((row) => row.id)
      .sort();
    const shiftsBefore = (await db.select().from(shift))
      .map((row) => row.id)
      .sort();
    await restoreDemoWorld(db, NOW_B);
    expect(
      (await db.select().from(sector)).map((row) => row.id).sort(),
    ).toEqual(sectorsBefore);
    expect((await db.select().from(shift)).map((row) => row.id).sort()).toEqual(
      shiftsBefore,
    );
    expect(await countOf("handover")).toBe(40);
    expect(await countOf("request")).toBe(15);
  });

  it("a conta de login do visitante é preservada: a restauração diária nunca regrava a senha", async () => {
    await restoreDemoWorld(db, NOW_A, { visitorPasswordHash: HASH_A });
    const [before] = await db.select().from(account);
    expect(before?.password).toBe(HASH_A);

    await restoreDemoWorld(db, NOW_B);
    const afterDaily = await db.select().from(account);
    expect(afterDaily).toHaveLength(1);
    expect(afterDaily[0]?.id).toBe(before?.id);
    expect(afterDaily[0]?.password).toBe(HASH_A);

    // O `demo:seed` com outra senha atualiza a mesma conta, sem criar outra.
    await restoreDemoWorld(db, NOW_B, { visitorPasswordHash: HASH_B });
    const afterSeed = await db.select().from(account);
    expect(afterSeed).toHaveLength(1);
    expect(afterSeed[0]?.id).toBe(before?.id);
    expect(afterSeed[0]?.password).toBe(HASH_B);
  });

  it("as sessões do visitante sobrevivem à restauração", async () => {
    await restoreDemoWorld(db, NOW_A, { visitorPasswordHash: HASH_A });
    const [visitor] = await db
      .select()
      .from(user)
      .where(eq(user.email, DEMO_VISITOR_EMAIL));
    const created = await insertSession(db, { userId: visitor?.id ?? "" });
    await restoreDemoWorld(db, NOW_B);
    const sessions = await db.select().from(session);
    expect(sessions.map((row) => row.id)).toEqual([created.id]);
  });

  it("as pessoas do mundo voltam ao perfil original (nome, papel, setor, ativa, avatar), por upsert", async () => {
    await restoreDemoWorld(db, NOW_A);
    const [helena] = await db
      .select()
      .from(user)
      .where(eq(user.email, "helena.marques@closery-demo.example"));
    const [marina] = await db
      .select()
      .from(user)
      .where(eq(user.email, "marina.duarte@closery-demo.example"));
    const [visitor] = await db
      .select()
      .from(user)
      .where(eq(user.email, DEMO_VISITOR_EMAIL));
    const originalHelena = { ...helena };

    // Estragos: desativada, outro nome e avatar; operadora virou administradora; visitante ganhou setor e outro nome.
    // Uma pessoa de fora ficou com o avatar original da Helena (que ela deixou livre ao trocar o dela).
    await db
      .update(user)
      .set({
        deactivatedAt: NOW_A,
        name: "Outro Nome",
        avatarFace: "01-01-01-01-01-00-00-01",
        avatarBg: "b6e3f4",
      })
      .where(eq(user.id, helena?.id ?? ""));
    const holder = await insertUser(db, {
      role: "admin",
      sectorId: null,
      email: "outra@example.test",
      avatarFace: originalHelena.avatarFace,
      avatarBg: originalHelena.avatarBg,
    });
    await db
      .update(user)
      .set({ role: "admin", sectorId: null })
      .where(eq(user.id, marina?.id ?? ""));
    await db
      .update(user)
      .set({ name: "Visitante Famoso", sectorId: demoSectorId("uld") })
      .where(eq(user.id, visitor?.id ?? ""));

    await restoreDemoWorld(db, NOW_B);

    const rows = await db.select().from(user);
    const byEmail = (email: string) => rows.find((row) => row.email === email);
    const restored = byEmail("helena.marques@closery-demo.example");
    expect(restored).toMatchObject({
      id: originalHelena.id,
      name: "Helena Marques",
      role: "admin",
      deactivatedAt: null,
      avatarFace: originalHelena.avatarFace,
      avatarBg: originalHelena.avatarBg,
    });
    expect(byEmail("marina.duarte@closery-demo.example")).toMatchObject({
      role: "operator",
      sectorId: demoSectorId("uld"),
    });
    expect(byEmail(DEMO_VISITOR_EMAIL)).toMatchObject({
      name: DEMO_VISITOR.name,
      sectorId: null,
    });
    // Quem tinha o avatar da Helena o perdeu (o índice único não deixa duas pessoas com a mesma combinação).
    expect(rows.find((row) => row.id === holder.id)).toMatchObject({
      avatarFace: null,
      avatarBg: null,
    });
    // Ninguém foi duplicado: continua uma linha por pessoa do mundo.
    expect(
      rows.filter((row) => row.email.endsWith("@closery-demo.example")),
    ).toHaveLength(DEMO_PEOPLE.length);
  });

  it("reaproveita a linha de uma pessoa do mundo que já existia com outro id (upsert pelo e-mail)", async () => {
    const [firstSector] = await db
      .insert(sector)
      .values({ name: "Antigo", color: "lilac" })
      .returning({ id: sector.id });
    await insertUser(db, {
      role: "operator",
      sectorId: firstSector?.id ?? null,
      email: demoEmailOf(DEMO_PEOPLE[2] ?? DEMO_VISITOR),
      name: "Nome Antigo",
    });
    const [existing] = await db.select().from(user);

    await restoreDemoWorld(db, NOW_A);

    const rows = await db.select().from(user);
    expect(rows).toHaveLength(9);
    const reused = rows.find((row) => row.id === existing?.id);
    expect(reused?.name).toBe(DEMO_PEOPLE[2]?.name);
    expect(await countOf("handover")).toBe(40);
  });

  it("tudo ou nada: uma falha no fim da restauração deixa o banco exatamente como estava", async () => {
    await restoreDemoWorld(db, NOW_A, { visitorPasswordHash: HASH_A });
    await visitorActivity();
    const before = await dump(client, SEQUENCED_TABLES);
    const beforeAccounts = await dump(client, ACCOUNT_TABLES);

    // Injeta a falha no último passo do seed (os comentários): a essa altura já foram apagadas e recriadas a operação inteira.
    await client.exec(`
      create function demo_falha_injetada() returns trigger language plpgsql as $$
      begin raise exception 'falha injetada pelo teste'; end $$;
      create trigger demo_falha_injetada before insert on request_comment
        for each row execute function demo_falha_injetada();
    `);
    try {
      await expect(restoreDemoWorld(db, NOW_B)).rejects.toThrow();
    } finally {
      await client.exec(`
        drop trigger demo_falha_injetada on request_comment;
        drop function demo_falha_injetada();
      `);
    }

    expect(await dump(client, SEQUENCED_TABLES)).toEqual(before);
    expect(await dump(client, ACCOUNT_TABLES)).toEqual(beforeAccounts);
    // E a restauração funciona de novo, depois que a causa some.
    await restoreDemoWorld(db, NOW_B);
    expect(await countOf("handover")).toBe(40);
  });

  it("resetDemoWorld (a porta da rota de reset) faz a mesma restauração, sem tocar na senha", async () => {
    await restoreDemoWorld(db, NOW_A, { visitorPasswordHash: HASH_A });
    await visitorActivity();
    await expect(resetDemoWorld(db, NOW_B)).resolves.toBeUndefined();
    expect(await countOf("handover")).toBe(40);
    expect(await countOf("invite")).toBe(0);
    const credentials = await db
      .select()
      .from(account)
      .where(eq(account.providerId, "credential"));
    expect(credentials.map((row) => row.password).sort()).toEqual(
      [HASH_A, "hash-do-operador"].sort(),
    );
  });

  it("nada do mundo é apagado por engano: itens e turnos guardam os ids determinísticos", async () => {
    await restoreDemoWorld(db, NOW_A);
    const itemIds = (await db.select().from(item)).map((row) => row.id).sort();
    await restoreDemoWorld(db, NOW_B);
    expect((await db.select().from(item)).map((row) => row.id).sort()).toEqual(
      itemIds,
    );
    expect(await db.select().from(request)).toHaveLength(15);
    expect(await db.select().from(invite)).toHaveLength(0);
  });
});

describe("restoreDemoWorld sobre as migrações reais", () => {
  it("aplica todas as migrações de ./drizzle num PGlite novo e restaura o mundo", async () => {
    const fresh = await migratedTo(MIGRATIONS.map((file) => file.slice(0, 4)));
    try {
      const freshDb = drizzle(fresh, { schema });
      const summary = await restoreDemoWorld(freshDb, NOW_A, {
        visitorPasswordHash: HASH_A,
      });
      expect(summary.handovers).toBe(40);
      const { rows } = await fresh.query<{ total: number }>(
        `select count(*)::int as total from "user" where email like '%@closery-demo.example'`,
      );
      expect(rows[0]?.total).toBe(9);
      // De novo sobre o banco já restaurado (a restauração diária).
      await restoreDemoWorld(freshDb, NOW_B);
      const handovers = await fresh.query<{ total: number }>(
        `select count(*)::int as total from handover`,
      );
      expect(handovers.rows[0]?.total).toBe(40);
    } finally {
      await fresh.close();
    }
  }, 60_000);
});
