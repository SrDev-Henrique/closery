// O perfil das pessoas do mundo visual: a combinação de avatar (rosto + fundo) de cada uma e o instante em que
// concluíram o "Configurar perfil". Sem isto o app visual levaria todo mundo a /perfil/configurar (o primeiro
// acesso). As combinações saem do MESMO sorteio do app (`randomCombo`, src/lib/avatarParts.ts) com um gerador
// semeado: o mesmo número, a mesma lista, em qualquer máquina e a qualquer hora, e nenhuma repete rosto + fundo
// (o índice único do banco recusaria). Puro: nada aqui lê o banco; quem grava é `restoreVisualProfiles`
// (world.ts) e os estados de cadastro (`addPeople`).
import {
  type AvatarCombo,
  faceKey,
  isTaken,
  randomCombo,
  type StoredAvatar,
} from "@/lib/avatarParts";

import { TWEAKS_TEXTS, VISUAL_PEOPLE } from "../vocabulary.mjs";

export type VisualPersonKey = keyof typeof VISUAL_PEOPLE;

/** O número do gerador semeado: mudar troca todos os avatares do mundo visual. */
export const VISUAL_PROFILE_SEED = 20261203;

/** Quando as pessoas do mundo visual concluíram o perfil: antes de qualquer dado dos estados. */
export const PROFILE_COMPLETED_AT = new Date("2026-10-01T12:00:00Z");

/** As quatro pessoas do mundo, na ordem do vocabulário (a Ana primeiro). */
export const VISUAL_PERSON_KEYS = Object.freeze(
  Object.keys(VISUAL_PEOPLE) as VisualPersonKey[],
);

const UINT32 = 2 ** 32;

/** O gerador mulberry32: um número em [0, 1), sempre a mesma sequência para a mesma semente. */
export function seededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / UINT32;
  };
}

/** A combinação como o banco a guarda (a chave do rosto e o fundo). */
export function storedOf(combo: AvatarCombo): StoredAvatar {
  return { face: faceKey(combo), bg: combo.bg };
}

let cached: readonly AvatarCombo[] | undefined;

/**
 * Todas as combinações do mundo, em ordem e sem repetição: primeiro as quatro pessoas do mundo base e, depois, as
 * pessoas de fora que os estados de cadastro criam (`TWEAKS_TEXTS.people`, uma combinação por índice). A lista é
 * calculada uma vez por processo; cada sorteio vê só as anteriores, então a combinação de um índice nunca muda
 * quando a quantidade de pessoas muda.
 */
export function visualCombos(): readonly AvatarCombo[] {
  if (cached) return cached;
  const total = VISUAL_PERSON_KEYS.length + TWEAKS_TEXTS.people.length;
  const rng = seededRng(VISUAL_PROFILE_SEED);
  const taken: StoredAvatar[] = [];
  const combos: AvatarCombo[] = [];
  for (let index = 0; index < total; index++) {
    const combo = randomCombo(rng, taken);
    if (isTaken(combo, taken)) {
      // `randomCombo` só desiste depois de 50 sorteios sem achar fundo livre: com a semente fixa isto nunca
      // acontece, e o teste (profiles.test.ts) o prova. Se a semente mudar e quebrar, falha alto aqui.
      throw new Error(
        `visual: sem combinação livre para a pessoa ${index + 1} (mude VISUAL_PROFILE_SEED)`,
      );
    }
    combos.push(combo);
    taken.push(storedOf(combo));
  }
  cached = Object.freeze(combos);
  return cached;
}

function comboAt(index: number): AvatarCombo {
  const combo = visualCombos()[index];
  // Fora da lista (índice além das pessoas do vocabulário) lança, nunca devolve a combinação de outra pessoa.
  if (!combo) throw new RangeError(`visual: sem combinação no índice ${index}`);
  return combo;
}

/** A combinação de uma das quatro pessoas do mundo base. */
export function personCombo(key: VisualPersonKey): AvatarCombo {
  return comboAt(VISUAL_PERSON_KEYS.indexOf(key));
}

/** A combinação da pessoa de fora de índice `index` em `TWEAKS_TEXTS.people` (0 é a primeira). */
export function teamMemberCombo(index: number): AvatarCombo {
  if (!Number.isInteger(index) || index < 0) {
    throw new RangeError(`visual: índice de pessoa inválido (${index})`);
  }
  return comboAt(VISUAL_PERSON_KEYS.length + index);
}
