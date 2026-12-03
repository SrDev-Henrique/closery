import { describe, expect, it } from "vitest";

import {
  AVATAR_BG_PALETTE,
  AVATAR_PARTS,
  type AvatarCombo,
  blockedBackgrounds,
  comboFromStored,
  faceKey,
  isAvatarBackground,
  isTaken,
  isValidCombo,
  parseFaceKey,
  randomCombo,
  type StoredAvatar,
  sameAvatar,
  startingCombo,
} from "./avatarParts";

const COMBO: AvatarCombo = {
  hair: 11,
  eyes: 3,
  brows: 8,
  nose: 2,
  lips: 20,
  beard: 0,
  glasses: 0,
  body: 6,
  bg: "ffd5dc",
};
const KEY = "11-03-08-02-20-00-00-06";

// Um gerador determinístico (mulberry32) para os sorteios do teste.
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("o catálogo", () => {
  it("tem as oito partes do protótipo, na ordem da chave, com as quantidades certas", () => {
    expect(
      AVATAR_PARTS.map(({ key, count, optional }) => [key, count, optional]),
    ).toEqual([
      ["hair", 30, false],
      ["eyes", 5, false],
      ["brows", 13, false],
      ["nose", 20, false],
      ["lips", 30, false],
      ["beard", 12, true],
      ["glasses", 11, true],
      ["body", 25, false],
    ]);
  });

  it("só barba e óculos aceitam 'sem'", () => {
    expect(
      AVATAR_PARTS.filter((part) => part.optional).map((part) => part.key),
    ).toEqual(["beard", "glasses"]);
  });

  it("tem 16 fundos distintos, em hex minúsculo de 6 dígitos sem #", () => {
    expect(AVATAR_BG_PALETTE).toHaveLength(16);
    expect(new Set(AVATAR_BG_PALETTE).size).toBe(16);
    for (const bg of AVATAR_BG_PALETTE) expect(bg).toMatch(/^[0-9a-f]{6}$/);
  });
});

describe("faceKey", () => {
  it("monta a chave canônica: oito grupos de dois dígitos, 00 = sem", () => {
    expect(faceKey(COMBO)).toBe(KEY);
  });

  it("o fundo não entra na chave do rosto", () => {
    const otherBg: AvatarCombo = { ...COMBO, bg: "b6e3f4" };
    expect(faceKey(otherBg)).toBe(KEY);
  });

  it("limites: variante mínima e máxima de cada parte", () => {
    expect(
      faceKey({
        hair: 1,
        eyes: 1,
        brows: 1,
        nose: 1,
        lips: 1,
        beard: 0,
        glasses: 0,
        body: 1,
      }),
    ).toBe("01-01-01-01-01-00-00-01");
    expect(
      faceKey({
        hair: 30,
        eyes: 5,
        brows: 13,
        nose: 20,
        lips: 30,
        beard: 12,
        glasses: 11,
        body: 25,
      }),
    ).toBe("30-05-13-20-30-12-11-25");
  });

  it("rostos diferentes dão chaves diferentes (mudar uma parte muda a chave)", () => {
    const keys = AVATAR_PARTS.map(({ key }) =>
      faceKey({ ...COMBO, [key]: COMBO[key] + 1 }),
    );
    expect(new Set([KEY, ...keys]).size).toBe(AVATAR_PARTS.length + 1);
  });
});

describe("parseFaceKey", () => {
  it("lê de volta o que faceKey escreveu", () => {
    expect(parseFaceKey(KEY)).toEqual({
      hair: 11,
      eyes: 3,
      brows: 8,
      nose: 2,
      lips: 20,
      beard: 0,
      glasses: 0,
      body: 6,
    });
  });

  it("aceita os extremos de cada parte", () => {
    expect(parseFaceKey("01-01-01-01-01-00-00-01")).not.toBeNull();
    expect(parseFaceKey("30-05-13-20-30-12-11-25")).not.toBeNull();
  });

  it.each([
    ["vazia", ""],
    ["só sete grupos", "11-03-08-02-20-00-00"],
    ["nove grupos", "11-03-08-02-20-00-00-06-01"],
    ["com letra", "11-03-08-02-20-00-00-0a"],
    ["sem hífen", "1103080220000006"],
    ["um dígito", "1-3-8-2-20-0-0-6"],
    ["com espaço", " 11-03-08-02-20-00-00-06"],
    ["com quebra de linha no fim", "11-03-08-02-20-00-00-06\n"],
    ["cabelo 0 (obrigatório)", "00-03-08-02-20-00-00-06"],
    ["cabelo 31 (acima do catálogo)", "31-03-08-02-20-00-00-06"],
    ["olhos 6", "11-06-08-02-20-00-00-06"],
    ["sobrancelhas 14", "11-03-14-02-20-00-00-06"],
    ["nariz 21", "11-03-08-21-20-00-00-06"],
    ["boca 31", "11-03-08-02-31-00-00-06"],
    ["barba 13", "11-03-08-02-20-13-00-06"],
    ["óculos 12", "11-03-08-02-20-00-12-06"],
    ["roupa 0 (obrigatória)", "11-03-08-02-20-00-00-00"],
    ["roupa 26", "11-03-08-02-20-00-00-26"],
  ])("recusa: %s", (_name, key) => {
    expect(parseFaceKey(key)).toBeNull();
  });
});

describe("comboFromStored", () => {
  it("junta o rosto e o fundo guardados no banco", () => {
    expect(comboFromStored(KEY, "ffd5dc")).toEqual(COMBO);
  });

  it("devolve null se o rosto ou o fundo não valem", () => {
    expect(comboFromStored("99-99-99-99-99-99-99-99", "ffd5dc")).toBeNull();
    expect(comboFromStored(KEY, "ffffff")).toBeNull();
    expect(comboFromStored(KEY, "#ffd5dc")).toBeNull();
    expect(comboFromStored(KEY, "FFD5DC")).toBeNull();
  });
});

describe("isValidCombo", () => {
  it("aceita a combinação do catálogo", () => {
    expect(isValidCombo(COMBO)).toBe(true);
  });

  it("aceita variante mínima, máxima e 'sem' de barba e óculos", () => {
    const min: AvatarCombo = {
      hair: 1,
      eyes: 1,
      brows: 1,
      nose: 1,
      lips: 1,
      beard: 0,
      glasses: 0,
      body: 1,
      bg: "b6e3f4",
    };
    const max: AvatarCombo = {
      hair: 30,
      eyes: 5,
      brows: 13,
      nose: 20,
      lips: 30,
      beard: 12,
      glasses: 11,
      body: 25,
      bg: "cfd8dc",
    };
    expect(isValidCombo(min)).toBe(true);
    expect(isValidCombo(max)).toBe(true);
  });

  it("aceita cada fundo da paleta", () => {
    for (const bg of AVATAR_BG_PALETTE) {
      expect(isValidCombo({ ...COMBO, bg })).toBe(true);
    }
  });

  it.each(
    AVATAR_PARTS.flatMap((part) => [
      [part.key, part.count + 1],
      [part.key, part.optional ? -1 : 0],
      [part.key, 1.5],
      [part.key, Number.NaN],
      [part.key, "3"],
      [part.key, null],
    ]),
  )("recusa %s = %j (fora do catálogo)", (key, value) => {
    expect(isValidCombo({ ...COMBO, [key as string]: value })).toBe(false);
  });

  it.each([
    ["fundo fora da paleta", "123456"],
    ["fundo com #", "#ffd5dc"],
    ["fundo em maiúsculas", "FFD5DC"],
    ["fundo vazio", ""],
    ["fundo número", 123456],
    ["fundo nulo", null],
  ])("recusa %s", (_name, bg) => {
    expect(isValidCombo({ ...COMBO, bg })).toBe(false);
  });

  it.each([
    null,
    undefined,
    "",
    42,
    [],
    {},
  ])("recusa o que não é uma combinação (%j)", (value) => {
    expect(isValidCombo(value)).toBe(false);
  });

  it("recusa a combinação a que falta uma parte", () => {
    const { hair: _hair, ...withoutHair } = COMBO;
    expect(isValidCombo(withoutHair)).toBe(false);
  });
});

describe("isAvatarBackground", () => {
  it("só a paleta vale", () => {
    expect(isAvatarBackground("b6e3f4")).toBe(true);
    expect(isAvatarBackground("b6e3f5")).toBe(false);
    expect(isAvatarBackground(undefined)).toBe(false);
  });
});

describe("sameAvatar", () => {
  it("as oito partes e o fundo iguais: é o mesmo avatar, mesmo em objetos diferentes", () => {
    expect(sameAvatar(COMBO, { ...COMBO })).toBe(true);
  });

  it("uma parte ou o fundo diferente: não é o mesmo", () => {
    expect(sameAvatar(COMBO, { ...COMBO, hair: 12 })).toBe(false);
    expect(sameAvatar(COMBO, { ...COMBO, beard: 1 })).toBe(false);
    expect(sameAvatar(COMBO, { ...COMBO, bg: "b6e3f4" })).toBe(false);
  });

  it("sem avatar (`null`) só é igual a sem avatar", () => {
    expect(sameAvatar(null, null)).toBe(true);
    expect(sameAvatar(COMBO, null)).toBe(false);
    expect(sameAvatar(null, COMBO)).toBe(false);
  });
});

describe("isTaken e blockedBackgrounds", () => {
  const taken: StoredAvatar[] = [
    { face: KEY, bg: "ffd5dc" },
    { face: KEY, bg: "c0aede" },
    { face: "01-01-01-01-01-00-00-01", bg: "b6e3f4" },
  ];

  it("a mesma combinação (rosto + fundo) está em uso", () => {
    expect(isTaken(COMBO, taken)).toBe(true);
    expect(isTaken({ ...COMBO, bg: "c0aede" }, taken)).toBe(true);
  });

  it("o mesmo rosto com outro fundo está livre", () => {
    expect(isTaken({ ...COMBO, bg: "b6e3f4" }, taken)).toBe(false);
  });

  it("o mesmo fundo com outro rosto está livre", () => {
    expect(isTaken({ ...COMBO, hair: 12 }, taken)).toBe(false);
  });

  it("ninguém usa nada: tudo livre", () => {
    expect(isTaken(COMBO, [])).toBe(false);
    expect(blockedBackgrounds(COMBO, [])).toEqual([]);
  });

  it("os fundos bloqueados para um rosto são só os das outras pessoas com aquele rosto, na ordem da paleta", () => {
    expect(blockedBackgrounds(COMBO, taken)).toEqual(["c0aede", "ffd5dc"]);
    expect(blockedBackgrounds({ ...COMBO, hair: 12 }, taken)).toEqual([]);
  });

  it("um rosto com os 16 fundos em uso bloqueia todos", () => {
    const everyBg = AVATAR_BG_PALETTE.map((bg) => ({ face: KEY, bg }));
    expect(blockedBackgrounds(COMBO, everyBg)).toEqual([...AVATAR_BG_PALETTE]);
  });
});

describe("randomCombo", () => {
  it("sempre devolve uma combinação válida", () => {
    const rng = seeded(7);
    for (let i = 0; i < 200; i++) {
      expect(isValidCombo(randomCombo(rng, []))).toBe(true);
    }
  });

  it("é determinístico para o mesmo gerador", () => {
    expect(randomCombo(seeded(3), [])).toEqual(randomCombo(seeded(3), []));
  });

  it("nunca devolve uma combinação em uso, mesmo com quase todos os fundos do rosto ocupados", () => {
    // Descobre o rosto que o sorteio vai escolher e ocupa 15 dos 16 fundos dele.
    const probe = randomCombo(seeded(11), []);
    const free = probe.bg;
    const taken = AVATAR_BG_PALETTE.filter((bg) => bg !== free).map((bg) => ({
      face: faceKey(probe),
      bg,
    }));
    const result = randomCombo(seeded(11), taken);
    expect(isTaken(result, taken)).toBe(false);
    expect(faceKey(result)).toBe(faceKey(probe));
    expect(result.bg).toBe(free);
  });

  it("com todos os fundos do rosto sorteado ocupados, tenta outro rosto", () => {
    const probe = randomCombo(seeded(5), []);
    const taken = AVATAR_BG_PALETTE.map((bg) => ({
      face: faceKey(probe),
      bg,
    }));
    const result = randomCombo(seeded(5), taken);
    expect(isTaken(result, taken)).toBe(false);
    expect(faceKey(result)).not.toBe(faceKey(probe));
  });

  it("se nenhum sorteio achar livre, devolve algo válido em vez de lançar", () => {
    // Um gerador constante sorteia sempre o mesmo rosto: com os 16 fundos dele ocupados não há saída.
    const constant = () => 0;
    const probe = randomCombo(constant, []);
    const taken = AVATAR_BG_PALETTE.map((bg) => ({
      face: faceKey(probe),
      bg,
    }));
    const result = randomCombo(constant, taken);
    expect(isValidCombo(result)).toBe(true);
  });

  it("um gerador que devolve 1 (fora de [0, 1)) não estoura o catálogo", () => {
    expect(isValidCombo(randomCombo(() => 1, []))).toBe(true);
    expect(isValidCombo(randomCombo(() => 0.9999999999, []))).toBe(true);
  });

  it("sorteia barba e óculos 'sem' e 'com' ao longo de muitos sorteios", () => {
    const rng = seeded(21);
    const combos = Array.from({ length: 200 }, () => randomCombo(rng, []));
    expect(combos.some((combo) => combo.beard === 0)).toBe(true);
    expect(combos.some((combo) => combo.beard > 0)).toBe(true);
    expect(combos.some((combo) => combo.glasses === 0)).toBe(true);
    expect(combos.some((combo) => combo.glasses > 0)).toBe(true);
  });
});

describe("startingCombo", () => {
  it("abre com a combinação sugerida quando ela está livre", () => {
    expect(startingCombo(seeded(1), [])).toEqual(COMBO);
  });

  it("devolve uma cópia: mexer nela não muda a sugestão seguinte", () => {
    const first = startingCombo(seeded(1), []);
    first.hair = 30;
    expect(startingCombo(seeded(1), [])).toEqual(COMBO);
  });

  it("se a sugerida é de outra pessoa, sorteia uma livre", () => {
    const taken = [{ face: KEY, bg: "ffd5dc" }];
    const result = startingCombo(seeded(1), taken);
    expect(isValidCombo(result)).toBe(true);
    expect(isTaken(result, taken)).toBe(false);
  });

  it("a mesma sugestão com outro fundo livre segue sendo a sugerida (só a combinação inteira conta)", () => {
    const taken = [{ face: KEY, bg: "c0aede" }];
    expect(startingCombo(seeded(1), taken)).toEqual(COMBO);
  });
});
