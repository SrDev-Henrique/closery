import { describe, expect, it } from "vitest";

import {
  AVATAR_PARTS,
  faceKey,
  isTaken,
  isValidCombo,
  randomCombo,
  type StoredAvatar,
  startingCombo,
} from "@/lib/avatarParts";
import {
  personCombo,
  seededRng,
  storedOf,
  teamMemberCombo,
  VISUAL_PERSON_KEYS,
  VISUAL_PROFILE_SEED,
  visualCombos,
} from "../../scripts/visual/seed/profiles";
import { TWEAKS_TEXTS } from "../../scripts/visual/vocabulary.mjs";

// As combinações de avatar do mundo visual (seed/profiles.ts): puras, determinísticas e sem repetição.

const total = VISUAL_PERSON_KEYS.length + TWEAKS_TEXTS.people.length;

describe("seededRng", () => {
  it("a mesma semente dá a mesma sequência, e cada número fica em [0, 1)", () => {
    const first = seededRng(7);
    const second = seededRng(7);
    const sequence = Array.from({ length: 200 }, () => first());
    expect(Array.from({ length: 200 }, () => second())).toEqual(sequence);
    for (const value of sequence) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("sementes diferentes dão sequências diferentes", () => {
    const a = seededRng(1);
    const b = seededRng(2);
    expect(Array.from({ length: 5 }, () => a())).not.toEqual(
      Array.from({ length: 5 }, () => b()),
    );
  });

  it("não fica parado num valor (nenhum repete 20 vezes seguidas)", () => {
    const rng = seededRng(VISUAL_PROFILE_SEED);
    expect(new Set(Array.from({ length: 20 }, () => rng())).size).toBe(20);
  });
});

describe("visualCombos", () => {
  it("há uma combinação para cada pessoa: as quatro do mundo base e as de fora do vocabulário", () => {
    expect(VISUAL_PERSON_KEYS).toEqual(["ana", "bruno", "carla", "diego"]);
    expect(visualCombos()).toHaveLength(total);
    expect(total).toBe(4 + TWEAKS_TEXTS.people.length);
  });

  it("todas valem no catálogo do app (partes e fundo), sem rosto fora das faixas", () => {
    for (const combo of visualCombos()) {
      expect(isValidCombo(combo)).toBe(true);
      for (const part of AVATAR_PARTS) {
        expect(combo[part.key]).toBeGreaterThanOrEqual(part.optional ? 0 : 1);
        expect(combo[part.key]).toBeLessThanOrEqual(part.count);
      }
    }
  });

  it("nenhuma repete rosto + fundo (o índice único do banco recusaria)", () => {
    const keys = visualCombos().map((combo) => `${faceKey(combo)}|${combo.bg}`);
    expect(new Set(keys).size).toBe(total);
  });

  it("é determinística: refazer o sorteio com a mesma semente dá a mesma lista", () => {
    const rng = seededRng(VISUAL_PROFILE_SEED);
    const taken: StoredAvatar[] = [];
    const again = Array.from({ length: total }, () => {
      const combo = randomCombo(rng, taken);
      taken.push(storedOf(combo));
      return combo;
    });
    expect(again).toEqual(visualCombos());
    // Chamar de novo devolve a mesma lista (calculada uma vez por processo).
    expect(visualCombos()).toBe(visualCombos());
  });

  it("a combinação de cada índice não depende de quantas pessoas existem: é a de quem veio antes", () => {
    const rng = seededRng(VISUAL_PROFILE_SEED);
    const taken: StoredAvatar[] = [];
    const firstFour = Array.from({ length: 4 }, () => {
      const combo = randomCombo(rng, taken);
      taken.push(storedOf(combo));
      return combo;
    });
    expect(VISUAL_PERSON_KEYS.map((key) => personCombo(key))).toEqual(
      firstFour,
    );
  });

  it("personCombo segue a ordem do vocabulário e teamMemberCombo começa depois das quatro", () => {
    expect(personCombo("ana")).toBe(visualCombos()[0]);
    expect(personCombo("diego")).toBe(visualCombos()[3]);
    expect(teamMemberCombo(0)).toBe(visualCombos()[4]);
    expect(teamMemberCombo(TWEAKS_TEXTS.people.length - 1)).toBe(
      visualCombos()[total - 1],
    );
  });

  it("teamMemberCombo recusa o índice que não existe", () => {
    expect(() => teamMemberCombo(TWEAKS_TEXTS.people.length)).toThrow(
      RangeError,
    );
    expect(() => teamMemberCombo(-1)).toThrow(RangeError);
  });

  it("o mundo todo deixa livre a combinação que o 'Criar avatar' sugere (o rascunho abre sem 'EM USO')", () => {
    const everyone = visualCombos().map(storedOf);
    const suggested = startingCombo(() => 0, []);
    expect(isTaken(suggested, everyone)).toBe(false);
    // Nenhuma pessoa do mundo tem sequer o rosto sugerido: o `perfil:equipe-com-avatares` o dá a três colegas.
    expect(
      everyone.filter((stored) => stored.face === faceKey(suggested)),
    ).toEqual([]);
  });

  it("a combinação de Ana está fixa: trocar a semente ou o sorteio troca todos os avatares do mundo visual", () => {
    // Mudar o número da semente ou o sorteio (`randomCombo`) quebra isto de propósito: as cópias do protótipo e as
    // capturas guardadas mostram estes avatares.
    expect(storedOf(personCombo("ana"))).toEqual({
      face: "07-05-06-02-22-00-00-23",
      bg: "b3a6e6",
    });
  });
});
