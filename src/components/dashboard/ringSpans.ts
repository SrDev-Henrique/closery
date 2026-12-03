/**
 * Onde cada fatia do anel da situação começa e termina. Lógica pura (sem React, sem I/O), vinda do
 * `spending-ring` do KokonutUI (@dorianbaffier, MIT, https://kokonutui.com) adaptado ao Closery
 * (Fase 5, D17) e hoje usada só pelo `SituationDonut`.
 */

export type RingSpan = { index: number; from: number; to: number };

/**
 * Onde cada fatia com valor começa e termina, em graus a partir do topo, no sentido horário.
 * Fatias zeradas não desenham; uma fatia pequena nunca fica abaixo de `minSweepDegrees` e a soma
 * dos arcos é sempre 360 − (fatias × vão). Sem `let` reatribuído: o React Compiler não aceita.
 */
export function ringSpans(
  values: readonly number[],
  total: number,
  gapDegrees: number,
  minSweepDegrees: number,
): RingSpan[] {
  const active = values
    .map((value, index) => ({ value, index }))
    .filter(({ value }) => value > 0);
  if (active.length === 0 || total <= 0) {
    return [];
  }
  const usable = 360 - active.length * gapDegrees;
  const raw = active.map(({ value }) => (value / total) * usable);
  const small = raw.filter((sweep) => sweep < minSweepDegrees).length;
  const bigSum = raw
    .filter((sweep) => sweep >= minSweepDegrees)
    .reduce((acc, sweep) => acc + sweep, 0);
  const scale = bigSum > 0 ? (usable - small * minSweepDegrees) / bigSum : 0;
  const sweeps = raw.map((sweep) => {
    if (bigSum === 0) {
      return usable / active.length;
    }
    return sweep < minSweepDegrees ? minSweepDegrees : sweep * scale;
  });
  return active.reduce<RingSpan[]>((acc, { index }, i) => {
    const from = (acc.at(-1)?.to ?? -gapDegrees / 2) + gapDegrees;
    acc.push({ index, from, to: from + sweeps[i] });
    return acc;
  }, []);
}
