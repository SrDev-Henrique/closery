import { describe, expect, it } from "vitest";

import { ringSpans } from "./ringSpans";

// O vão e o mínimo do desenho do handoff (README §2).
const GAP = 2.6;
const MIN = 3;

const sweepSum = (spans: ReturnType<typeof ringSpans>) =>
  spans.reduce((acc, span) => acc + (span.to - span.from), 0);

describe("ringSpans", () => {
  it("fatias zeradas não desenham e o índice de origem é preservado", () => {
    const spans = ringSpans([10, 0, 30, 0], 40, GAP, MIN);
    expect(spans.map((span) => span.index)).toEqual([0, 2]);
  });

  it("a soma dos arcos é 360 menos os vãos, do primeiro ao último grau", () => {
    const spans = ringSpans([1200, 300, 40, 0], 1540, GAP, MIN);
    expect(spans).toHaveLength(3);
    expect(sweepSum(spans)).toBeCloseTo(360 - 3 * GAP, 6);
    expect(spans[0]?.from).toBeCloseTo(GAP / 2, 6);
    expect(spans.at(-1)?.to).toBeCloseTo(360 - GAP / 2, 6);
    for (const [i, span] of spans.entries()) {
      const next = spans[i + 1];
      if (next) {
        expect(next.from - span.to).toBeCloseTo(GAP, 6);
      }
    }
  });

  it("os arcos seguem a proporção dos valores quando nenhum é pequeno", () => {
    const spans = ringSpans([75, 25], 100, GAP, MIN);
    const [first, second] = spans.map((span) => span.to - span.from);
    expect((first ?? 0) / (second ?? 1)).toBeCloseTo(3, 6);
  });

  it("uma fatia minúscula nunca fica abaixo do mínimo nem inverte o arco (100000 contra 1)", () => {
    const spans = ringSpans([100000, 1], 100001, GAP, MIN);
    expect(spans[1] ? spans[1].to - spans[1].from : 0).toBeCloseTo(MIN, 6);
    expect(sweepSum(spans)).toBeCloseTo(360 - 2 * GAP, 6);
    for (const span of spans) {
      expect(span.to).toBeGreaterThan(span.from);
    }
  });

  it("uma fatia só ocupa o anel inteiro, menos o vão", () => {
    const spans = ringSpans([0, 5], 5, GAP, MIN);
    expect(spans).toEqual([{ index: 1, from: GAP / 2, to: 360 - GAP / 2 }]);
  });

  it("sem total ou sem valor não há arco", () => {
    expect(ringSpans([0, 0], 0, GAP, MIN)).toEqual([]);
    expect(ringSpans([], 0, GAP, MIN)).toEqual([]);
    expect(ringSpans([5], 0, GAP, MIN)).toEqual([]);
  });
});
