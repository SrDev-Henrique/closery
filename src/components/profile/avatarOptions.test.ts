import { describe, expect, it } from "vitest";

import {
  AVATAR_BG_PALETTE,
  AVATAR_PARTS,
  type AvatarCombo,
  faceKey,
} from "@/lib/avatarParts";

import {
  AVATAR_TABS,
  avatarHint,
  avatarOptions,
  refusedCombo,
  tabLabel,
} from "./avatarOptions";

const DRAFT: AvatarCombo = {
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

describe("AVATAR_TABS", () => {
  it("as oito partes na ordem do catálogo e o Fundo por último", () => {
    expect(AVATAR_TABS.map((tab) => tab.label)).toEqual([
      "Cabelo",
      "Olhos",
      "Sobrancelhas",
      "Nariz",
      "Boca",
      "Barba",
      "Óculos",
      "Roupa",
      "Fundo",
    ]);
    expect(AVATAR_TABS.slice(0, -1).map((tab) => tab.key)).toEqual(
      AVATAR_PARTS.map((part) => part.key),
    );
    expect(tabLabel("bg")).toBe("Fundo");
    expect(tabLabel("glasses")).toBe("Óculos");
  });
});

describe("avatarOptions: partes do rosto", () => {
  it("cabelo: uma opção por variante (1 a 30), a atual marcada, nenhuma bloqueada", () => {
    const options = avatarOptions("hair", DRAFT, []);

    expect(options).toHaveLength(30);
    expect(options[0]?.label).toBe("Cabelo 1");
    expect(options.filter((option) => option.checked)).toHaveLength(1);
    expect(options.find((option) => option.checked)?.combo.hair).toBe(11);
    expect(options.every((option) => !option.taken && !option.none)).toBe(true);
  });

  it("cada opção é o avatar inteiro com aquela variante, sem mexer no resto", () => {
    const option = avatarOptions("eyes", DRAFT, []).find(
      (candidate) => candidate.combo.eyes === 5,
    );

    expect(option?.combo).toEqual({ ...DRAFT, eyes: 5 });
  });

  it("barba e óculos começam pela opção 'Sem' (0), e ela vale como marcada no rascunho sem eles", () => {
    const beard = avatarOptions("beard", DRAFT, []);
    const glasses = avatarOptions("glasses", DRAFT, []);

    expect(beard).toHaveLength(13);
    expect(glasses).toHaveLength(12);
    expect(beard[0]).toMatchObject({
      none: true,
      checked: true,
      label: "Barba sem",
    });
    expect(glasses[0]).toMatchObject({ none: true, label: "Óculos sem" });
    expect(beard[1]?.label).toBe("Barba 1");
  });

  it("parte do rosto nunca bloqueia, mesmo que o rosto já seja de outra pessoa", () => {
    const taken = AVATAR_BG_PALETTE.map((bg) => ({
      face: faceKey(DRAFT),
      bg,
    }));

    expect(
      avatarOptions("hair", DRAFT, taken).every((option) => !option.taken),
    ).toBe(true);
  });

  it("os ids não se repetem", () => {
    const ids = AVATAR_TABS.flatMap((tab) =>
      avatarOptions(tab.key, DRAFT, []).map((option) => option.id),
    );

    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("avatarOptions: fundo", () => {
  it("16 cores, a atual marcada, todas livres sem ninguém com esse rosto", () => {
    const options = avatarOptions("bg", DRAFT, []);

    expect(options).toHaveLength(16);
    expect(options.find((option) => option.checked)?.combo.bg).toBe("ffd5dc");
    expect(options.every((option) => !option.taken)).toBe(true);
    expect(options[3]?.label).toBe("Fundo cor 4");
  });

  it("bloqueia só as cores que, com este rosto, já são de outra pessoa", () => {
    const options = avatarOptions("bg", DRAFT, [
      { face: faceKey(DRAFT), bg: "c0aede" },
      { face: faceKey(DRAFT), bg: "b6e3f4" },
      // Outro rosto com a cor 'd1d4f9': não bloqueia nada aqui.
      { face: faceKey({ ...DRAFT, hair: 12 }), bg: "d1d4f9" },
    ]);

    expect(
      options.filter((option) => option.taken).map((option) => option.combo.bg),
    ).toEqual(["b6e3f4", "c0aede"]);
    expect(options.find((option) => option.combo.bg === "c0aede")?.label).toBe(
      "Fundo cor 2, em uso por outra pessoa",
    );
  });

  it("a cor do próprio rascunho pode vir bloqueada (corrida): continua marcada e bloqueada", () => {
    const option = avatarOptions("bg", DRAFT, [
      { face: faceKey(DRAFT), bg: "ffd5dc" },
    ]).find((candidate) => candidate.checked);

    expect(option?.taken).toBe(true);
  });
});

describe("avatarHint", () => {
  it("nas partes do rosto, a mesma dica", () => {
    expect(avatarHint("hair", 0)).toBe(
      "Escolha à vontade. Se o rosto ficar igual ao de outra pessoa, só o fundo precisa ser diferente.",
    );
    expect(avatarHint("body", 5)).toBe(avatarHint("hair", 0));
  });

  it("no fundo: livres, uma bloqueada ou várias", () => {
    expect(avatarHint("bg", 0)).toBe(
      "Todas as cores estão livres para esse rosto.",
    );
    expect(avatarHint("bg", 1)).toBe(
      "1 cor bloqueada: outras pessoas já usam esse mesmo rosto com elas.",
    );
    expect(avatarHint("bg", 3)).toBe(
      "3 cores bloqueadas: outras pessoas já usam esse mesmo rosto com elas.",
    );
  });
});

describe("refusedCombo", () => {
  const failure = (code: "AVATAR_TAKEN" | "AVATAR_RACE" | "INTERNAL") =>
    ({ ok: false, code, message: "x" }) as const;

  it("a pré-checagem (AVATAR_TAKEN) e a corrida (AVATAR_RACE) devolvem a combinação enviada, como o banco a guarda", () => {
    for (const code of ["AVATAR_TAKEN", "AVATAR_RACE"] as const) {
      expect(refusedCombo(failure(code), DRAFT), code).toEqual({
        face: faceKey(DRAFT),
        bg: "ffd5dc",
      });
    }
  });

  it("qualquer outra falha não bloqueia cor nenhuma", () => {
    expect(refusedCombo(failure("INTERNAL"), DRAFT)).toBeNull();
  });

  it("sem avatar enviado (remover) não há combinação a bloquear", () => {
    expect(refusedCombo(failure("AVATAR_TAKEN"), null)).toBeNull();
  });
});
