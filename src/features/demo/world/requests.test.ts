import { describe, expect, it } from "vitest";

import { MAX_QUANTITY } from "@/features/handovers/limits";
import { STALE_AFTER_MS } from "@/features/requests/limits";
import { REQUEST_STATUSES } from "@/lib/requestStatuses";
import { spDate } from "../../../../test/clock";
import { DEMO_DESTINATIONS, demoItemByKey, demoSectorByKey } from "./catalog";
import { planHandovers } from "./handovers";
import { DEMO_EMPLOYEES } from "./people";
import { type PlannedRequest, planRequests } from "./requests";
import { DAY_MS } from "./time";

const NOWS = [
  spDate("2026-12-03", "15:30"),
  spDate("2027-01-15", "03:10"),
  spDate("2026-12-06", "06:00"),
] as const;

const SLUGS = new Set(DEMO_EMPLOYEES.map((person) => person.slug));
const DESTINATION_KEYS = new Set(DEMO_DESTINATIONS.map((entry) => entry.key));

function planFor(now: Date): PlannedRequest[] {
  return planRequests(now, planHandovers(now));
}

describe.each(
  NOWS.map((now) => [now.toISOString(), now] as const),
)("planRequests (%s)", (_label, now) => {
  const handovers = planHandovers(now);
  const plan = planRequests(now, handovers);

  it("tem 15 solicitações, em todos os status", () => {
    expect(plan).toHaveLength(15);
    const counts = Object.fromEntries(
      REQUEST_STATUSES.map((status) => [
        status,
        plan.filter((entry) => entry.status === status).length,
      ]),
    );
    expect(counts).toEqual({
      requested: 4,
      in_transit: 4,
      delivered: 5,
      cancelled: 2,
    });
  });

  it("a maioria tem comentários, de autores variados", () => {
    const commented = plan.filter((entry) => entry.comments.length > 0);
    expect(commented.length).toBeGreaterThan(plan.length / 2);
    // Sem contar o motivo do cancelamento, que é um comentário do próprio fluxo.
    const conversations = plan.filter((entry) =>
      entry.comments.some((comment) => comment.statusEventId === null),
    );
    expect(conversations.length).toBeGreaterThanOrEqual(10);
    const authors = new Set(
      plan.flatMap((entry) =>
        entry.comments.map((comment) => comment.authorSlug),
      ),
    );
    expect(authors.size).toBeGreaterThanOrEqual(6);
    for (const slug of authors) expect(SLUGS.has(slug)).toBe(true);
  });

  it("nenhum evento, comentário ou criação cai no futuro, e a ordem do tempo é a certa", () => {
    for (const entry of plan) {
      expect(entry.createdAt.getTime()).toBeLessThanOrEqual(now.getTime());
      expect(entry.statusChangedAt.getTime()).toBeLessThanOrEqual(
        now.getTime(),
      );
      expect(entry.statusChangedAt.getTime()).toBeGreaterThanOrEqual(
        entry.createdAt.getTime(),
      );
      const times = entry.events.map((event) => event.changedAt.getTime());
      expect(times).toEqual([...times].sort((a, b) => a - b));
      for (const comment of entry.comments) {
        expect(comment.createdAt.getTime()).toBeGreaterThanOrEqual(
          entry.createdAt.getTime(),
        );
        expect(comment.createdAt.getTime()).toBeLessThanOrEqual(now.getTime());
      }
      const stamps = entry.comments.map((comment) =>
        comment.createdAt.getTime(),
      );
      expect(stamps).toEqual([...stamps].sort((a, b) => a - b));
    }
  });

  it("cobre as últimas semanas, até 17 dias atrás", () => {
    const oldest = Math.min(...plan.map((entry) => entry.createdAt.getTime()));
    const newest = Math.max(...plan.map((entry) => entry.createdAt.getTime()));
    expect(now.getTime() - oldest).toBeGreaterThan(14 * DAY_MS);
    expect(now.getTime() - oldest).toBeLessThan(21 * DAY_MS);
    expect(now.getTime() - newest).toBeLessThan(12 * 3_600_000);
  });

  it("o histórico de status fecha: nasce solicitada, cada passo parte de onde o anterior parou", () => {
    for (const entry of plan) {
      const [created, ...moves] = entry.events;
      expect(created?.fromStatus).toBeNull();
      expect(created?.toStatus).toBe("requested");
      expect(created?.changedAt).toEqual(entry.createdAt);
      expect(created?.changedBy).toBe(entry.createdBy);
      let status = "requested";
      for (const move of moves) {
        expect(move.fromStatus).toBe(status);
        expect(move.toStatus).not.toBe(move.fromStatus);
        status = move.toStatus;
      }
      expect(entry.status).toBe(status);
      const last = entry.events.at(-1);
      expect(entry.statusChangedAt).toEqual(last?.changedAt);
    }
  });

  it("a cancelada carrega o motivo como comentário ligado ao evento do cancelamento", () => {
    const cancelled = plan.filter((entry) => entry.status === "cancelled");
    expect(cancelled).toHaveLength(2);
    for (const entry of cancelled) {
      const event = entry.events.at(-1);
      const reasons = entry.comments.filter(
        (comment) => comment.statusEventId !== null,
      );
      expect(reasons).toHaveLength(1);
      expect(reasons[0]?.statusEventId).toBe(event?.id);
      expect(reasons[0]?.body.trim()).not.toBe("");
    }
    // Só a cancelada tem comentário ligado a evento.
    const linked = plan
      .filter((entry) => entry.status !== "cancelled")
      .flatMap((entry) => entry.comments)
      .filter((comment) => comment.statusEventId !== null);
    expect(linked).toHaveLength(0);
  });

  it("tem solicitações abertas paradas há mais de 72 h, e outras recentes", () => {
    const open = plan.filter(
      (entry) => entry.status === "requested" || entry.status === "in_transit",
    );
    const stale = open.filter(
      (entry) =>
        now.getTime() - entry.statusChangedAt.getTime() > STALE_AFTER_MS,
    );
    expect(stale.length).toBeGreaterThanOrEqual(2);
    expect(open.length - stale.length).toBeGreaterThanOrEqual(3);
  });

  it("o destino é exatamente um: o da lista ou o texto do Outro", () => {
    for (const entry of plan) {
      expect(
        (entry.destinationKey === null) !== (entry.destinationOther === null),
      ).toBe(true);
      if (entry.destinationKey !== null) {
        expect(DESTINATION_KEYS.has(entry.destinationKey)).toBe(true);
      } else {
        expect(entry.destinationOther?.trim()).not.toBe("");
      }
      expect(entry.description.trim()).not.toBe("");
      expect(entry.description.length).toBeLessThanOrEqual(500);
    }
    expect(plan.some((entry) => entry.destinationOther !== null)).toBe(true);
  });

  it("os itens pedidos são de estoque do próprio setor, em inteiros positivos", () => {
    for (const entry of plan) {
      const sector = demoSectorByKey(entry.sectorKey);
      const keys = entry.items.map((line) => line.itemKey);
      expect(new Set(keys).size).toBe(keys.length);
      for (const line of entry.items) {
        expect(demoItemByKey(sector, line.itemKey).kind).toBe("stock");
        expect(Number.isInteger(line.quantity)).toBe(true);
        expect(line.quantity).toBeGreaterThan(0);
        expect(line.quantity).toBeLessThanOrEqual(MAX_QUANTITY);
      }
      expect(SLUGS.has(entry.createdBy)).toBe(true);
    }
  });

  it("a passagem de origem, quando há, é do mesmo setor e já existia no pedido", () => {
    const byId = new Map(handovers.map((entry) => [entry.id, entry]));
    for (const entry of plan) {
      if (entry.originHandoverId === null) continue;
      const origin = byId.get(entry.originHandoverId);
      expect(origin).toBeDefined();
      expect(origin?.sectorKey).toBe(entry.sectorKey);
      expect(origin?.createdAt.getTime()).toBeLessThanOrEqual(
        entry.createdAt.getTime(),
      );
    }
  });

  it("os ids são únicos e o plano é puro", () => {
    const ids = [
      ...plan.map((entry) => entry.id),
      ...plan.flatMap((entry) => entry.events.map((event) => event.id)),
      ...plan.flatMap((entry) => entry.comments.map((comment) => comment.id)),
    ];
    expect(new Set(ids).size).toBe(ids.length);
    expect(planFor(now)).toEqual(plan);
  });
});

describe("planRequests: relativo ao relógio", () => {
  it("andar o relógio sete dias anda todos os instantes sete dias", () => {
    const base = NOWS[0];
    const moved = new Date(base.getTime() + 7 * DAY_MS);
    const before = planFor(base);
    const after = planFor(moved);
    for (const [index, entry] of before.entries()) {
      const next = after[index];
      expect(next?.status).toBe(entry.status);
      expect(next?.createdAt.getTime()).toBe(
        entry.createdAt.getTime() + 7 * DAY_MS,
      );
      expect(next?.statusChangedAt.getTime()).toBe(
        entry.statusChangedAt.getTime() + 7 * DAY_MS,
      );
      expect(
        next?.comments.map((comment) => comment.createdAt.getTime()),
      ).toEqual(
        entry.comments.map(
          (comment) => comment.createdAt.getTime() + 7 * DAY_MS,
        ),
      );
    }
  });
});
