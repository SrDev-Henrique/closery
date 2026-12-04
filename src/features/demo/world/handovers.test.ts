import { describe, expect, it } from "vitest";

import { HANDOVER_STATUSES } from "@/db/schema/handovers";
import { MAX_QUANTITY } from "@/features/handovers/limits";
import {
  addDays,
  saoPauloParts,
  todayInSaoPaulo,
} from "@/features/handovers/saoPaulo";
import { spDate } from "../../../../test/clock";
import { DEMO_SECTORS, demoSectorByKey } from "./catalog";
import {
  earliestOperationalDate,
  enumerateSlots,
  isCovered,
  type PlannedHandover,
  planHandovers,
} from "./handovers";
import { DEMO_EMPLOYEES } from "./people";
import { DAY_MS, MINUTE_MS } from "./time";

// Três instantes de partes diferentes do dia (tarde, madrugada com o turno da noite rodando, começo da manhã) e de
// épocas diferentes: o plano não pode depender do dia nem da hora em que roda.
const NOWS = [
  spDate("2026-12-03", "15:30"),
  spDate("2027-01-15", "03:10"),
  spDate("2026-12-06", "06:00"),
  spDate("2026-12-07", "22:00"),
] as const;

const SLUGS = new Set(DEMO_EMPLOYEES.map((person) => person.slug));
const ADMIN_SLUGS = new Set(
  DEMO_EMPLOYEES.filter((person) => person.role === "admin").map(
    (person) => person.slug,
  ),
);

function instantsOf(planned: PlannedHandover): Date[] {
  return [
    planned.createdAt,
    planned.updatedAt,
    ...(planned.deliveredAt ? [planned.deliveredAt] : []),
    ...(planned.confirmedAt ? [planned.confirmedAt] : []),
    ...planned.corrections.map((correction) => correction.correctedAt),
  ];
}

describe("isCovered", () => {
  const coverage = { dense: 3, stride: 4, reach: 12 };

  it("cobre todos os turnos recentes, depois um a cada `stride`, até o alcance", () => {
    const covered = Array.from({ length: 14 }, (_, k) =>
      isCovered(coverage, k),
    );
    expect(covered.flatMap((yes, k) => (yes ? [k] : []))).toEqual([
      0, 1, 2, 3, 7, 11,
    ]);
  });

  it("nunca cobre turno negativo nem além do alcance", () => {
    expect(isCovered(coverage, -1)).toBe(false);
    expect(isCovered(coverage, 12)).toBe(false);
    expect(isCovered({ dense: 0, stride: 1, reach: 0 }, 0)).toBe(false);
  });
});

describe("enumerateSlots", () => {
  it("devolve os turnos encerrados do mais recente para o mais antigo, sem repetir", () => {
    const uld = demoSectorByKey("uld");
    const { ended } = enumerateSlots(uld, NOWS[0]);
    const ends = ended.map((slot) => slot.endsAt.getTime());
    expect(ends).toEqual([...ends].sort((a, b) => b - a));
    expect(new Set(ends).size).toBe(ends.length);
    expect(
      ended.every((slot) => slot.endsAt.getTime() < NOWS[0].getTime()),
    ).toBe(true);
  });

  it("à tarde, o turno da tarde do ULD está rodando e o da manhã acabou", () => {
    const uld = demoSectorByKey("uld");
    const { ended, running } = enumerateSlots(uld, NOWS[0]);
    expect(running.map((slot) => slot.shiftKey)).toEqual(["tarde"]);
    expect(ended[0]?.shiftKey).toBe("manha");
    expect(ended[0]?.date).toBe("2026-12-03");
  });

  it("de madrugada, o turno da noite que atravessa a meia-noite roda e fica no dia em que começou", () => {
    const uld = demoSectorByKey("uld");
    const { running } = enumerateSlots(uld, NOWS[1]);
    expect(running).toHaveLength(1);
    expect(running[0]?.shiftKey).toBe("noite");
    expect(running[0]?.date).toBe("2027-01-14");
  });

  it("um turno que acabou há menos de um minuto não é nem encerrado nem em andamento", () => {
    const uld = demoSectorByKey("uld");
    const justEnded = new Date(
      spDate("2026-12-03", "14:00").getTime() + 20_000,
    );
    const { ended, running } = enumerateSlots(uld, justEnded);
    expect(
      ended.some(
        (slot) => slot.endsAt.getTime() > justEnded.getTime() - MINUTE_MS,
      ),
    ).toBe(false);
    expect(running.map((slot) => slot.shiftKey)).toEqual(["tarde"]);
  });
});

describe.each(
  NOWS.map((now) => [now.toISOString(), now] as const),
)("planHandovers (%s)", (_label, now) => {
  const plan = planHandovers(now);
  const today = todayInSaoPaulo(now);

  it("tem cerca de 40 passagens, com a contagem por setor fixa qualquer que seja a hora", () => {
    expect(plan).toHaveLength(40);
    const bySector = Object.fromEntries(
      DEMO_SECTORS.map((sector) => [
        sector.key,
        plan.filter((entry) => entry.sectorKey === sector.key).length,
      ]),
    );
    // ULD: 21 encerradas + o rascunho do turno em andamento; Doca: 11; Pátio: 7 (uma é o rascunho esquecido).
    expect(bySector).toEqual({ uld: 22, doca: 11, patio: 7 });
  });

  it("tem passagens em todos os status, a maioria confirmada", () => {
    const counts = Object.fromEntries(
      HANDOVER_STATUSES.map((status) => [
        status,
        plan.filter((entry) => entry.status === status).length,
      ]),
    );
    expect(counts).toEqual({ draft: 2, delivered: 3, confirmed: 35 });
    expect(counts.confirmed).toBeGreaterThan(plan.length / 2);
  });

  it("cobre as últimas três semanas e nunca tem dia no futuro", () => {
    const dates = plan.map((entry) => entry.operationalDate).sort();
    expect(dates.every((date) => date <= today)).toBe(true);
    // Datas ISO ordenam como texto.
    expect((dates.at(-1) ?? "") >= addDays(today, -1)).toBe(true);
    const oldest = dates[0] ?? today;
    expect(oldest <= addDays(today, -17)).toBe(true);
    expect(oldest >= addDays(today, -24)).toBe(true);
    expect(earliestOperationalDate(plan, now)).toBe(oldest);
  });

  it("nenhum instante cai no futuro", () => {
    for (const entry of plan) {
      for (const instant of instantsOf(entry)) {
        expect(instant.getTime()).toBeLessThanOrEqual(now.getTime());
      }
    }
  });

  it("não repete setor + turno + dia", () => {
    const keys = plan.map(
      (entry) =>
        `${entry.sectorKey}|${entry.shiftKey}|${entry.operationalDate}`,
    );
    expect(new Set(keys).size).toBe(keys.length);
    expect(new Set(plan.map((entry) => entry.id)).size).toBe(plan.length);
  });

  it("o estado de cada passagem é coerente com o que o banco exige", () => {
    for (const entry of plan) {
      if (entry.status === "draft") {
        expect(entry.deliveredBy).toBeNull();
        expect(entry.deliveredAt).toBeNull();
        expect(entry.confirmedBy).toBeNull();
        expect(entry.confirmedAt).toBeNull();
        expect(entry.confirmationNote).toBeNull();
        expect(entry.shiftNameSnapshot).toBeNull();
      } else {
        expect(entry.deliveredBy).not.toBeNull();
        expect(entry.deliveredAt).not.toBeNull();
        expect(entry.shiftNameSnapshot).not.toBeNull();
      }
      if (entry.status === "delivered") {
        expect(entry.confirmedBy).toBeNull();
        expect(entry.confirmedAt).toBeNull();
      }
      if (entry.status === "confirmed") {
        expect(entry.confirmedBy).not.toBeNull();
        expect(entry.confirmedAt).not.toBeNull();
        // Quem entregou nunca confirma.
        expect(entry.confirmedBy).not.toBe(entry.deliveredBy);
      }
      for (const slug of [
        entry.deliveredBy,
        entry.confirmedBy,
        entry.updatedBy,
      ]) {
        if (slug !== null) expect(SLUGS.has(slug)).toBe(true);
      }
    }
  });

  it("a entrega acontece no fim do turno e o recebimento logo depois", () => {
    const slack = 10 * MINUTE_MS;
    for (const entry of plan) {
      if (entry.deliveredAt === null) continue;
      expect(
        Math.abs(entry.deliveredAt.getTime() - entry.shiftEndsAt.getTime()),
      ).toBeLessThanOrEqual(slack);
      if (entry.confirmedAt !== null) {
        expect(entry.confirmedAt.getTime()).toBeGreaterThanOrEqual(
          entry.deliveredAt.getTime(),
        );
        expect(
          entry.confirmedAt.getTime() - entry.deliveredAt.getTime(),
        ).toBeLessThanOrEqual(2 * 60 * MINUTE_MS);
      }
    }
  });

  it("o turno de cada passagem é o do catálogo (horário de parede de São Paulo)", () => {
    for (const entry of plan) {
      const sector = demoSectorByKey(entry.sectorKey);
      const turn = sector.shifts.find((shift) => shift.key === entry.shiftKey);
      expect(turn).toBeDefined();
      const start = saoPauloParts(entry.shiftStartsAt);
      const end = saoPauloParts(entry.shiftEndsAt);
      const minutes = (hhmm: string) =>
        Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
      expect(start.date).toBe(entry.operationalDate);
      expect(start.minutes).toBe(minutes(turn?.startsAt ?? ""));
      expect(end.minutes).toBe(minutes(turn?.endsAt ?? ""));
      if (entry.shiftNameSnapshot !== null) {
        expect(entry.shiftNameSnapshot).toBe(turn?.name);
      }
    }
  });

  it("as contagens são inteiros de 0 ao teto, dos itens do próprio setor, sem repetir item", () => {
    for (const entry of plan) {
      const sector = demoSectorByKey(entry.sectorKey);
      const keys = entry.items.map((line) => line.itemKey);
      expect(new Set(keys).size).toBe(keys.length);
      const known = new Set(sector.items.map((item) => item.key));
      for (const line of entry.items) {
        expect(known.has(line.itemKey)).toBe(true);
        expect(Number.isInteger(line.quantity)).toBe(true);
        expect(line.quantity).toBeGreaterThanOrEqual(0);
        expect(line.quantity).toBeLessThanOrEqual(MAX_QUANTITY);
        expect(line.note === null || line.note.length <= 200).toBe(true);
      }
      // A entrega congela todos os itens do setor; o rascunho tem só as primeiras linhas.
      if (entry.status === "draft") {
        expect(entry.items.length).toBeGreaterThan(0);
        expect(entry.items.length).toBeLessThan(sector.items.length);
      } else {
        expect(entry.items).toHaveLength(sector.items.length);
      }
      expect(entry.occurrencesText.length).toBeLessThanOrEqual(2000);
      expect(entry.nextShiftText.length).toBeLessThanOrEqual(2000);
    }
  });

  it("tem algumas correções do administrador, cada uma com motivo, antigo, novo, quem e quando", () => {
    const corrected = plan.filter((entry) => entry.corrections.length > 0);
    expect(corrected).toHaveLength(6);
    for (const entry of corrected) {
      expect(entry.status).toBe("confirmed");
      const lastCorrection = entry.corrections[0];
      expect(entry.updatedBy).toBe(lastCorrection?.correctedBy);
      expect(entry.updatedAt).toEqual(lastCorrection?.correctedAt);
      for (const correction of entry.corrections) {
        expect(correction.reason.trim()).not.toBe("");
        expect(correction.oldValue).not.toBe(correction.newValue);
        expect(ADMIN_SLUGS.has(correction.correctedBy)).toBe(true);
        expect(correction.correctedAt.getTime()).toBeGreaterThan(
          entry.confirmedAt?.getTime() ?? Number.POSITIVE_INFINITY,
        );
        expect(correction.correctedAt.getTime()).toBeLessThanOrEqual(
          now.getTime(),
        );
        const isItemField =
          correction.field === "item_quantity" ||
          correction.field === "item_note";
        expect(correction.itemKey !== null).toBe(isItemField);
        // O valor vigente da passagem é o novo.
        if (correction.field === "occurrences_text") {
          expect(entry.occurrencesText).toBe(correction.newValue);
        }
        if (correction.field === "next_shift_text") {
          expect(entry.nextShiftText).toBe(correction.newValue);
        }
        const line = entry.items.find(
          (candidate) => candidate.itemKey === correction.itemKey,
        );
        if (correction.field === "item_quantity") {
          expect(String(line?.quantity)).toBe(correction.newValue);
          expect(Number(correction.oldValue)).toBeGreaterThanOrEqual(0);
        }
        if (correction.field === "item_note") {
          expect(line?.note).toBe(correction.newValue);
        }
      }
    }
  });

  it("o plano é uma função pura: o mesmo instante dá o mesmo resultado", () => {
    expect(planHandovers(now)).toEqual(plan);
  });
});

describe("planHandovers: relativo ao relógio", () => {
  it("andar o relógio sete dias anda todas as datas sete dias", () => {
    const base = NOWS[0];
    const later = new Date(base.getTime() + 7 * DAY_MS);
    const before = planHandovers(base);
    const after = planHandovers(later);
    expect(after).toHaveLength(before.length);
    for (const [index, entry] of before.entries()) {
      const moved = after[index];
      expect(moved?.sectorKey).toBe(entry.sectorKey);
      expect(moved?.shiftKey).toBe(entry.shiftKey);
      expect(moved?.status).toBe(entry.status);
      expect(moved?.operationalDate).toBe(addDays(entry.operationalDate, 7));
      // O turno anda sete dias exatos; os horários de entrega e recebimento (com jitter da chave) seguem o turno.
      expect(moved?.shiftStartsAt.getTime()).toBe(
        entry.shiftStartsAt.getTime() + 7 * DAY_MS,
      );
      expect(moved?.shiftEndsAt.getTime()).toBe(
        entry.shiftEndsAt.getTime() + 7 * DAY_MS,
      );
      expect(moved?.deliveredAt === null).toBe(entry.deliveredAt === null);
      expect(moved?.confirmedAt === null).toBe(entry.confirmedAt === null);
      if (moved?.deliveredAt) {
        expect(
          Math.abs(moved.deliveredAt.getTime() - moved.shiftEndsAt.getTime()),
        ).toBeLessThanOrEqual(10 * MINUTE_MS);
      }
    }
  });

  it("o conteúdo de uma passagem encerrada não muda quando só ela envelhece (mesma chave, mesmas contagens)", () => {
    // Uma hora depois do fim do turno da manhã de 2026-12-03 e, de novo, 24 h depois: a passagem do ULD da manhã
    // do dia 3 troca de "a mais recente" para "uma de ontem", mas as contagens vêm da chave dela, não da posição.
    const early = planHandovers(spDate("2026-12-03", "15:30"));
    const next = planHandovers(spDate("2026-12-04", "15:30"));
    const find = (list: PlannedHandover[]) =>
      list.find(
        (entry) =>
          entry.sectorKey === "uld" &&
          entry.shiftKey === "manha" &&
          entry.operationalDate === "2026-12-03",
      );
    expect(find(early)?.items).toEqual(find(next)?.items);
    expect(find(early)?.occurrencesText).toBe(find(next)?.occurrencesText);
  });
});
