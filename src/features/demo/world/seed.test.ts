import type { PGlite } from "@electric-sql/pglite";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { and, asc, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { account, user } from "@/db/schema/auth";
import { destination, item, shift } from "@/db/schema/catalog";
import {
  HANDOVER_STATUSES,
  handover,
  handoverCorrection,
  handoverItem,
} from "@/db/schema/handovers";
import { operationSettings } from "@/db/schema/operation";
import {
  request,
  requestComment,
  requestItem,
  requestStatusEvent,
} from "@/db/schema/requests";
import { sector } from "@/db/schema/sectors";
import {
  DEMO_EMAIL_DOMAIN,
  DEMO_VISITOR_EMAIL,
  isDemoEmail,
} from "@/features/demo/constants";
import { MAX_QUANTITY } from "@/features/handovers/limits";
import { comboFromStored } from "@/lib/avatarParts";
import { REQUEST_STATUSES } from "@/lib/requestStatuses";
import { createTestAuth } from "../../../../test/auth";
import { spDate } from "../../../../test/clock";
import { createTestDb, resetDb, type TestDb } from "../../../../test/db";
import { DEMO_SECTORS } from "./catalog";
import { planHandovers } from "./handovers";
import { demoSectorId } from "./ids";
import {
  DEMO_EMPLOYEES,
  DEMO_PEOPLE,
  DEMO_VISITOR,
  demoEmailOf,
} from "./people";
import { planRequests } from "./requests";
import { type DemoWorldSummary, seedDemoWorld } from "./seed";

const PASSWORD = "senha-da-demo-123";

// Dois instantes de épocas e horas diferentes: o mundo é relativo ao relógio injetado.
const NOWS = [
  spDate("2026-12-03", "15:30"),
  spDate("2027-02-20", "03:10"),
] as const;

let client: PGlite;
let db: TestDb;
let visitorHash: string;

beforeAll(async () => {
  ({ client, db } = await createTestDb());
  visitorHash = await hashPassword(PASSWORD);
});

afterAll(async () => {
  await client.close();
});

// Colunas `timestamptz` com instante (as de `user` e `operation_settings` não têm fuso e são conferidas em JS).
const TIMESTAMPTZ_COLUMNS: readonly (readonly [
  table: string,
  column: string,
])[] = [
  ["sector", "created_at"],
  ["shift", "created_at"],
  ["item", "created_at"],
  ["destination", "created_at"],
  ["handover", "created_at"],
  ["handover", "updated_at"],
  ["handover", "delivered_at"],
  ["handover", "confirmed_at"],
  ["handover_correction", "corrected_at"],
  ["request", "created_at"],
  ["request", "status_changed_at"],
  ["request_status_event", "changed_at"],
  ["request_comment", "created_at"],
];

describe.each(
  NOWS.map((now) => [now.toISOString(), now] as const),
)("seedDemoWorld (%s)", (_label, now) => {
  let summary: DemoWorldSummary;
  const expectedHandovers = planHandovers(now);
  const expectedRequests = planRequests(now, expectedHandovers);

  beforeAll(async () => {
    await resetDb(client);
    summary = await seedDemoWorld(db, {
      now,
      visitorPasswordHash: visitorHash,
    });
  });

  it("grava o mundo com as contagens prometidas", async () => {
    expect(summary).toMatchObject({
      sectors: 3,
      users: 9,
      handovers: 40,
      requests: 15,
    });
    expect(await db.select().from(sector)).toHaveLength(3);
    expect(await db.select().from(shift)).toHaveLength(7);
    expect(await db.select().from(item)).toHaveLength(15);
    expect(await db.select().from(destination)).toHaveLength(5);
    expect(await db.select().from(user)).toHaveLength(9);
    expect(await db.select().from(handover)).toHaveLength(40);
    expect(await db.select().from(request)).toHaveLength(15);
    expect(await db.select().from(requestComment)).toHaveLength(
      summary.comments,
    );
    expect(await db.select().from(handoverCorrection)).toHaveLength(
      summary.corrections,
    );
    expect(await db.select().from(requestItem)).toHaveLength(
      expectedRequests.reduce((total, entry) => total + entry.items.length, 0),
    );
    expect(await db.select().from(handoverItem)).toHaveLength(
      expectedHandovers.reduce((total, entry) => total + entry.items.length, 0),
    );
  });

  it("a configuração inicial da operação está concluída, antes de agora", async () => {
    const rows = await db.select().from(operationSettings);
    expect(rows).toHaveLength(1);
    const completed = rows[0]?.setupCompletedAt;
    expect(completed).toBeInstanceOf(Date);
    expect((completed as Date).getTime()).toBeLessThanOrEqual(now.getTime());
  });

  it("os setores têm turnos e itens com unidade; os turnos e os itens aparecem em ordem", async () => {
    for (const entry of DEMO_SECTORS) {
      const shifts = await db
        .select()
        .from(shift)
        .where(eq(shift.sectorId, demoSectorId(entry.key)))
        .orderBy(asc(shift.sortOrder));
      expect(shifts.map((row) => row.name)).toEqual(
        entry.shifts.map((turn) => turn.name),
      );
      expect(shifts.map((row) => row.sortOrder)).toEqual(
        entry.shifts.map((_, index) => index + 1),
      );
      const items = await db
        .select()
        .from(item)
        .where(eq(item.sectorId, demoSectorId(entry.key)))
        .orderBy(asc(item.sortOrder));
      expect(items.map((row) => row.name)).toEqual(
        entry.items.map((entryItem) => entryItem.name),
      );
      for (const row of items) {
        expect(row.unit.trim()).not.toBe("");
        expect(row.active).toBe(true);
      }
      // Há item de controle e de estoque em cada setor (o estoque alimenta o pedido de material).
      expect(new Set(items.map((row) => row.kind))).toEqual(
        new Set(["control", "stock"]),
      );
    }
  });

  it("tem passagens em todos os status, a maioria confirmada", async () => {
    const rows = await db.select().from(handover);
    for (const status of HANDOVER_STATUSES) {
      expect(rows.some((row) => row.status === status)).toBe(true);
    }
    const confirmed = rows.filter((row) => row.status === "confirmed");
    expect(confirmed.length).toBeGreaterThan(rows.length / 2);
  });

  it("a entrega congela nome, unidade e tipo dos itens; o rascunho ainda não", async () => {
    const rows = await db
      .select({
        status: handover.status,
        quantity: handoverItem.quantity,
        name: handoverItem.itemNameSnapshot,
        unit: handoverItem.itemUnitSnapshot,
        kind: handoverItem.itemKindSnapshot,
      })
      .from(handoverItem)
      .innerJoin(handover, eq(handover.id, handoverItem.handoverId));
    expect(rows.length).toBeGreaterThan(100);
    for (const row of rows) {
      expect(Number.isInteger(row.quantity)).toBe(true);
      expect(row.quantity).toBeGreaterThanOrEqual(0);
      expect(row.quantity).toBeLessThanOrEqual(MAX_QUANTITY);
      if (row.status === "draft") {
        expect([row.name, row.unit, row.kind]).toEqual([null, null, null]);
      } else {
        expect(row.name).not.toBeNull();
        expect(row.unit).not.toBeNull();
        expect(row.kind).not.toBeNull();
      }
    }
  });

  it("as correções do administrador têm motivo, valor antigo e novo, autor e instante, e batem com a passagem", async () => {
    const corrections = await db.select().from(handoverCorrection);
    expect(corrections.length).toBeGreaterThanOrEqual(5);
    const admins = new Set(
      (await db.select().from(user).where(eq(user.role, "admin"))).map(
        (row) => row.id,
      ),
    );
    for (const correction of corrections) {
      expect(correction.reason.trim()).not.toBe("");
      expect(correction.oldValue).not.toBe(correction.newValue);
      expect(admins.has(correction.correctedBy)).toBe(true);
      const [owner] = await db
        .select()
        .from(handover)
        .where(eq(handover.id, correction.handoverId));
      expect(owner?.status).toBe("confirmed");
      expect(owner?.updatedBy).toBeTruthy();
      expect(correction.correctedAt.getTime()).toBeGreaterThan(
        owner?.confirmedAt?.getTime() ?? Number.POSITIVE_INFINITY,
      );
      if (correction.itemId) {
        const [line] = await db
          .select()
          .from(handoverItem)
          .where(
            and(
              eq(handoverItem.handoverId, correction.handoverId),
              eq(handoverItem.itemId, correction.itemId),
            ),
          );
        if (correction.field === "item_quantity") {
          expect(String(line?.quantity)).toBe(correction.newValue);
        } else {
          expect(line?.note ?? "").toBe(correction.newValue);
        }
      }
      if (correction.field === "occurrences_text") {
        expect(owner?.occurrencesText).toBe(correction.newValue);
      }
      if (correction.field === "next_shift_text") {
        expect(owner?.nextShiftText).toBe(correction.newValue);
      }
    }
  });

  it("tem solicitações em todos os status, a maioria com comentários, e a cancelada com o motivo ligado ao evento", async () => {
    const requests = await db.select().from(request);
    for (const status of REQUEST_STATUSES) {
      expect(requests.some((row) => row.status === status)).toBe(true);
    }
    const comments = await db.select().from(requestComment);
    const commented = new Set(comments.map((row) => row.requestId));
    expect(commented.size).toBeGreaterThan(requests.length / 2);
    const events = await db.select().from(requestStatusEvent);
    for (const row of requests.filter(
      (entry) => entry.status === "cancelled",
    )) {
      const reasons = comments.filter(
        (comment) =>
          comment.requestId === row.id && comment.statusEventId !== null,
      );
      expect(reasons).toHaveLength(1);
      const linked = events.find(
        (event) => event.id === reasons[0]?.statusEventId,
      );
      expect(linked?.toStatus).toBe("cancelled");
      expect(reasons[0]?.deletedAt).toBeNull();
    }
    // O último evento de cada solicitação é o status dela (ordem total: instante e depois `seq`).
    for (const row of requests) {
      const own = events
        .filter((event) => event.requestId === row.id)
        .sort(
          (a, b) =>
            a.changedAt.getTime() - b.changedAt.getTime() || a.seq - b.seq,
        );
      expect(own.at(-1)?.toStatus).toBe(row.status);
      expect(own.at(-1)?.changedAt).toEqual(row.statusChangedAt);
    }
  });

  it("nenhuma data fica depois de `now`", async () => {
    for (const [table, column] of TIMESTAMPTZ_COLUMNS) {
      const { rows } = await client.query<{ total: number }>(
        `select count(*)::int as total from "${table}" where "${column}" > $1::timestamptz`,
        [now.toISOString()],
      );
      expect(rows[0]?.total, `${table}.${column}`).toBe(0);
    }
    for (const row of await db.select().from(user)) {
      expect(row.createdAt.getTime()).toBeLessThanOrEqual(now.getTime());
      expect(row.profileCompletedAt?.getTime()).toBeLessThanOrEqual(
        now.getTime(),
      );
    }
    const [settings] = await db.select().from(operationSettings);
    expect(settings?.setupCompletedAt?.getTime()).toBeLessThanOrEqual(
      now.getTime(),
    );
  });

  it("todas as datas são relativas a `now`: a passagem mais recente é de hoje ou de ontem e a mais antiga tem cerca de três semanas", async () => {
    const dates = (await db.select().from(handover))
      .map((row) => row.operationalDate)
      .sort();
    const nowDay = now.toISOString().slice(0, 10);
    const spanDays =
      (Date.parse(`${dates.at(-1)}T00:00:00Z`) -
        Date.parse(`${dates[0]}T00:00:00Z`)) /
      86_400_000;
    expect(spanDays).toBeGreaterThanOrEqual(17);
    expect(spanDays).toBeLessThanOrEqual(23);
    expect(
      Math.abs(
        Date.parse(`${dates.at(-1)}T00:00:00Z`) -
          Date.parse(`${nowDay}T00:00:00Z`),
      ),
    ).toBeLessThanOrEqual(2 * 86_400_000);
  });

  it("todos os e-mails são do domínio reservado, e só o visitante tem conta de login", async () => {
    const users = await db.select().from(user);
    expect(users).toHaveLength(DEMO_PEOPLE.length);
    for (const row of users) {
      expect(isDemoEmail(row.email)).toBe(true);
      expect(row.email.endsWith(`@${DEMO_EMAIL_DOMAIN}`)).toBe(true);
      expect(row.deactivatedAt).toBeNull();
      expect(row.profileCompletedAt).toBeInstanceOf(Date);
      expect(
        comboFromStored(row.avatarFace ?? "", row.avatarBg ?? ""),
      ).not.toBeNull();
    }
    const accounts = await db.select().from(account);
    expect(accounts).toHaveLength(1);
    const visitor = users.find((row) => row.email === DEMO_VISITOR_EMAIL);
    expect(accounts[0]).toMatchObject({
      userId: visitor?.id,
      accountId: visitor?.id,
      providerId: "credential",
    });
    for (const person of DEMO_EMPLOYEES) {
      const row = users.find((entry) => entry.email === demoEmailOf(person));
      expect(row?.role).toBe(person.role);
      expect(row?.sectorId).toBe(
        person.sectorKey ? demoSectorId(person.sectorKey) : null,
      );
    }
    expect(visitor).toMatchObject({
      role: "admin",
      sectorId: null,
      name: DEMO_VISITOR.name,
    });
  });
});

describe("seedDemoWorld: o visitante e a senha", () => {
  beforeEach(async () => {
    await resetDb(client);
  });

  it("sem o hash, ninguém tem conta de login", async () => {
    await seedDemoWorld(db, { now: NOWS[0] });
    expect(await db.select().from(account)).toHaveLength(0);
  });

  it("o hash vai para a conta do visitante no formato do Better Auth, e a senha entra", async () => {
    await seedDemoWorld(db, { now: NOWS[0], visitorPasswordHash: visitorHash });
    const [row] = await db.select().from(account);
    expect(row?.password).toBe(visitorHash);
    expect(row?.password).not.toContain(PASSWORD);
    expect(
      await verifyPassword({ hash: row?.password ?? "", password: PASSWORD }),
    ).toBe(true);

    const auth = createTestAuth(db);
    const signedIn = await auth.api.signInEmail({
      body: { email: DEMO_VISITOR_EMAIL, password: PASSWORD },
    });
    expect(signedIn.user.email).toBe(DEMO_VISITOR_EMAIL);
    await expect(
      auth.api.signInEmail({
        body: { email: DEMO_VISITOR_EMAIL, password: "outra-senha-123" },
      }),
    ).rejects.toThrow();
  });

  it("um funcionário inventado não entra: sem conta, não há senha", async () => {
    await seedDemoWorld(db, { now: NOWS[0], visitorPasswordHash: visitorHash });
    const auth = createTestAuth(db);
    await expect(
      auth.api.signInEmail({
        body: {
          email: demoEmailOf(DEMO_EMPLOYEES[0] ?? DEMO_VISITOR),
          password: PASSWORD,
        },
      }),
    ).rejects.toThrow();
  });

  it("rodar de novo sobre o mundo que já existe falha inteiro e não deixa nada pela metade", async () => {
    await seedDemoWorld(db, { now: NOWS[0], visitorPasswordHash: visitorHash });
    const before = await client.query<{ total: number }>(
      `select (select count(*) from sector)::int + (select count(*) from handover)::int + (select count(*) from request)::int + (select count(*) from request_comment)::int as total`,
    );
    await expect(
      seedDemoWorld(db, { now: NOWS[1], visitorPasswordHash: visitorHash }),
    ).rejects.toThrow();
    const after = await client.query<{ total: number }>(
      `select (select count(*) from sector)::int + (select count(*) from handover)::int + (select count(*) from request)::int + (select count(*) from request_comment)::int as total`,
    );
    expect(after.rows[0]?.total).toBe(before.rows[0]?.total);
    expect(await db.select().from(account)).toHaveLength(1);
  });
});
