import { describe, expect, it } from "vitest";
import { spDate } from "../../../test/clock";
import type { HistoryRow } from "./history";
import type { HistoryFilters } from "./historyFilters";
import {
  activeFilterCount,
  avatarTilt,
  groupHistoryByDay,
  pageWindow,
} from "./historyPresentation";

const NOW = spDate("2026-11-21", "14:30");

function row(date: string, key = `${date}:shift`): HistoryRow {
  return {
    key,
    operationalDate: date,
    shiftId: "shift",
    shiftName: "Manhã",
    sectorId: "sector",
    sectorName: "Setor Teste",
    sectorColor: "lilac",
    shiftStartsAt: "06:00",
    shiftEndsAt: "14:00",
    handoverId: null,
    deliveredById: null,
    situation: "missing",
    corrected: false,
    hasDraft: false,
    deliveredByName: null,
    deliveredAt: null,
    draftSavedAt: null,
    draftSavedByName: null,
    draftSavedById: null,
    confirmedByName: null,
    confirmedAt: null,
  };
}

function filters(overrides: Partial<HistoryFilters> = {}): HistoryFilters {
  return {
    period: "7",
    from: "2026-11-15",
    to: "2026-11-21",
    shiftId: null,
    situation: "all",
    itemId: null,
    ...overrides,
  };
}

describe("groupHistoryByDay", () => {
  it("vazio devolve nenhum grupo", () => {
    expect(groupHistoryByDay([], NOW)).toEqual([]);
  });

  it("agrupa linhas do mesmo dia e preserva a ordem recebida", () => {
    const groups = groupHistoryByDay(
      [row("2026-11-19"), row("2026-11-19", "outro"), row("2026-11-21")],
      NOW,
    );
    expect(groups.map((group) => group.key)).toEqual([
      "2026-11-19",
      "2026-11-21",
    ]);
    expect(groups[0]?.rows).toHaveLength(2);
    expect(groups[0]?.rows[0]?.key).toBe("2026-11-19:shift");
  });

  it("rótulos Hoje, Ontem e por extenso com mês abreviado", () => {
    const groups = groupHistoryByDay(
      [row("2026-11-21"), row("2026-11-20"), row("2026-11-17")],
      NOW,
    );
    expect(groups.map((group) => group.label)).toEqual([
      "Hoje",
      "Ontem",
      "Terça-feira, 17 nov",
    ]);
    expect(groups[0]?.date).toBe("21/11/2026");
  });

  it("virada de mês e de ano", () => {
    const groups = groupHistoryByDay(
      [row("2026-12-31"), row("2027-01-01"), row("2026-11-30")],
      spDate("2027-01-02", "10:00"),
    );
    expect(groups.map((group) => group.label)).toEqual([
      "Quinta-feira, 31 dez",
      "Ontem",
      "Segunda-feira, 30 nov",
    ]);
  });
});

describe("pageWindow", () => {
  it("até 7 páginas, todas aparecem", () => {
    expect(pageWindow(1, 1)).toEqual([1]);
    expect(pageWindow(1, 2)).toEqual([1, 2]);
    expect(pageWindow(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("acima de 7, vizinhança da atual com reticências", () => {
    expect(pageWindow(1, 20)).toEqual([1, 2, 3, 4, 5, "gap", 20]);
    expect(pageWindow(10, 20)).toEqual([1, "gap", 9, 10, 11, "gap", 20]);
    expect(pageWindow(19, 20)).toEqual([1, "gap", 16, 17, 18, 19, 20]);
  });

  it("limites: página 0 e página além do fim não quebram", () => {
    expect(pageWindow(0, 20)).toEqual([1, 2, 3, 4, 5, "gap", 20]);
    expect(pageWindow(99, 20)).toEqual([1, "gap", 16, 17, 18, 19, 20]);
  });
});

describe("activeFilterCount", () => {
  it("padrão é zero", () => {
    expect(activeFilterCount(filters())).toBe(0);
  });

  it("conta cada filtro e as combinações", () => {
    expect(activeFilterCount(filters({ period: "30" }))).toBe(1);
    expect(activeFilterCount(filters({ period: "range" }))).toBe(1);
    expect(activeFilterCount(filters({ shiftId: "turno" }))).toBe(1);
    expect(activeFilterCount(filters({ itemId: "item" }))).toBe(1);
    expect(activeFilterCount(filters({ situation: "missing" }))).toBe(1);
    expect(
      activeFilterCount(
        filters({
          period: "30",
          shiftId: "turno",
          itemId: "item",
          situation: "expected",
        }),
      ),
    ).toBe(4);
  });
});

describe("avatarTilt", () => {
  it("é estável para a mesma chave e muda entre chaves diferentes", () => {
    expect(avatarTilt("sector:shift:2026-11-20")).toBe(
      avatarTilt("sector:shift:2026-11-20"),
    );
    expect(avatarTilt("outra:chave:2026-11-20")).not.toBe(
      avatarTilt("sector:shift:2026-11-20"),
    );
  });

  it("fica entre -4 e 4 graus, com uma casa decimal", () => {
    for (let i = 0; i < 200; i++) {
      const value = Number.parseFloat(avatarTilt(`linha-${i}`));
      expect(Number.isFinite(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(-4);
      expect(value).toBeLessThanOrEqual(4);
      expect(avatarTilt(`linha-${i}`)).toMatch(/^-?\d(\.\d)?deg$/);
    }
  });
});
