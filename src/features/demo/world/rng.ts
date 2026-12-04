const UINT32 = 2 ** 32;

// FNV-1a de 32 bits: o texto vira a semente do gerador.
function seedOf(text: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

// O gerador mulberry32 sobre uma semente de texto: um número em [0, 1), sempre a mesma sequência para o mesmo texto.
// As quantidades e os textos do mundo inventado não podem mudar a cada restauração (a demo é uma vitrine estável),
// por isso nada aqui usa `Math.random`.
export function demoRng(seed: string): () => number {
  let state = seedOf(seed);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / UINT32;
  };
}

/** Um inteiro entre `min` e `max`, os dois incluídos. */
export function intBetween(
  rng: () => number,
  min: number,
  max: number,
): number {
  return min + Math.min(max - min, Math.floor(rng() * (max - min + 1)));
}

/** Um elemento da lista, pelo sorteio. */
export function pickFrom<T>(rng: () => number, list: readonly T[]): T {
  const chosen =
    list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
  if (chosen === undefined) throw new RangeError("lista vazia");
  return chosen;
}
