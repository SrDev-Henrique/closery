import { describe, expect, it } from "vitest";

import { spDate } from "../../../../test/clock";
import {
  demoDestinationId,
  demoItemId,
  demoSectorId,
  demoShiftId,
  demoUserId,
  demoUuid,
} from "./ids";
import { demoRng, intBetween, pickFrom } from "./rng";
import {
  earlier,
  later,
  plusHours,
  plusMinutes,
  saoPauloInstant,
} from "./time";

const UUID_V5 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("demoUuid", () => {
  it("é um UUID válido e o mesmo nome dá sempre o mesmo id", () => {
    const id = demoUuid("handover", "uld", "manha", "2026-12-03");
    expect(id).toMatch(UUID_V5);
    expect(demoUuid("handover", "uld", "manha", "2026-12-03")).toBe(id);
  });

  it("nomes diferentes dão ids diferentes", () => {
    const ids = [
      demoUuid("sector", "uld"),
      demoUuid("sector", "doca"),
      demoUuid("shift", "uld"),
      demoUuid("sector", "uld", "x"),
    ];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("os atalhos de catálogo são determinísticos e distintos entre si", () => {
    expect(demoSectorId("uld")).toBe(demoSectorId("uld"));
    const ids = [
      demoSectorId("uld"),
      demoShiftId("uld", "manha"),
      demoShiftId("doca", "manha"),
      demoItemId("uld", "stretch"),
      demoItemId("doca", "stretch"),
      demoDestinationId("armazem"),
    ];
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(UUID_V5);
  });

  it("o id do usuário leva o prefixo do mundo inventado", () => {
    expect(demoUserId("helena.marques")).toBe("demo-helena.marques");
  });
});

describe("demoRng", () => {
  it("a mesma semente dá a mesma sequência, em [0, 1)", () => {
    const first = demoRng("semente");
    const second = demoRng("semente");
    for (let index = 0; index < 50; index++) {
      const value = first();
      expect(value).toBe(second());
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("sementes diferentes dão sequências diferentes", () => {
    const sequence = (seed: string) => {
      const rng = demoRng(seed);
      return Array.from({ length: 5 }, () => rng());
    };
    expect(sequence("a")).not.toEqual(sequence("b"));
  });

  it("intBetween respeita os dois limites, inclusive quando são iguais", () => {
    const rng = demoRng("limites");
    const seen = new Set<number>();
    for (let index = 0; index < 200; index++) {
      const value = intBetween(rng, 3, 6);
      expect(Number.isInteger(value)).toBe(true);
      seen.add(value);
    }
    expect([...seen].sort()).toEqual([3, 4, 5, 6]);
    expect(intBetween(rng, 7, 7)).toBe(7);
  });

  it("pickFrom devolve um elemento da lista e lança na lista vazia", () => {
    const rng = demoRng("lista");
    expect(["a", "b", "c"]).toContain(pickFrom(rng, ["a", "b", "c"]));
    expect(() => pickFrom(rng, [])).toThrow("lista vazia");
  });
});

describe("saoPauloInstant", () => {
  it("é o instante do relógio de parede de São Paulo", () => {
    expect(saoPauloInstant("2026-12-03", "06:00")).toEqual(
      spDate("2026-12-03", "06:00"),
    );
    expect(saoPauloInstant("2026-12-03", "00:00").toISOString()).toBe(
      "2026-12-03T03:00:00.000Z",
    );
    expect(saoPauloInstant("2026-12-03", "23:59").toISOString()).toBe(
      "2026-12-04T02:59:00.000Z",
    );
  });

  it("recusa horário fora do formato HH:mm", () => {
    for (const bad of ["6:00", "24:00", "12:60", "", "12h"]) {
      expect(() => saoPauloInstant("2026-12-03", bad)).toThrow(
        "horário inválido",
      );
    }
  });

  it("as somas e os extremos de tempo são os esperados", () => {
    const base = spDate("2026-12-03", "10:00");
    expect(plusMinutes(base, 30)).toEqual(spDate("2026-12-03", "10:30"));
    expect(plusHours(base, -2)).toEqual(spDate("2026-12-03", "08:00"));
    expect(earlier(base, plusMinutes(base, 1))).toBe(base);
    expect(later(base, plusMinutes(base, 1))).toEqual(plusMinutes(base, 1));
  });
});
