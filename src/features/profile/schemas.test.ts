import { describe, expect, it } from "vitest";

import { firstFieldErrors } from "@/features/admin/schemas";
import {
  AVATAR_BG_PALETTE,
  AVATAR_PARTS,
  type AvatarCombo,
} from "@/lib/avatarParts";

import {
  AVATAR_INVALID_MESSAGE,
  PROFILE_NAME_REQUIRED_MESSAGE,
  PROFILE_NAME_TOO_LONG_MESSAGE,
} from "./messages";
import {
  avatarSchema,
  PROFILE_NAME_MAX_LENGTH,
  profileNameSchema,
  saveAvatarSchema,
  saveProfileSchema,
} from "./schemas";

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

function errorsOf(input: unknown) {
  const parsed = saveProfileSchema.safeParse(input);
  if (parsed.success) throw new Error("a entrada deveria ser recusada");
  return firstFieldErrors(parsed.error);
}

describe("profileNameSchema", () => {
  it("normaliza: aparas, espaços colapsados e NFC", () => {
    expect(profileNameSchema.parse("  Ana   Teste ")).toBe("Ana Teste");
    // "e" + acento combinante vira o "é" composto.
    expect(profileNameSchema.parse("José")).toBe("José");
  });

  it("vazio, só espaços, ausente e o que não é texto: 'Informe seu nome.'", () => {
    for (const value of ["", "   ", "\t\n", undefined, null, 7, {}, []]) {
      const parsed = profileNameSchema.safeParse(value);
      expect(parsed.success, String(value)).toBe(false);
      expect(parsed.error?.issues[0]?.message).toBe(
        PROFILE_NAME_REQUIRED_MESSAGE,
      );
    }
  });

  it("aceita 1 caractere e exatamente 40", () => {
    expect(profileNameSchema.parse("A")).toBe("A");
    const forty = "a".repeat(PROFILE_NAME_MAX_LENGTH);
    expect(profileNameSchema.parse(forty)).toBe(forty);
  });

  it("recusa 41 caracteres com a mensagem do limite", () => {
    const parsed = profileNameSchema.safeParse(
      "a".repeat(PROFILE_NAME_MAX_LENGTH + 1),
    );
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0]?.message).toBe(
      PROFILE_NAME_TOO_LONG_MESSAGE,
    );
  });

  it("conta pontos de código, não unidades UTF-16 (um emoji vale 1)", () => {
    const fortyEmojis = "😀".repeat(PROFILE_NAME_MAX_LENGTH);
    expect(profileNameSchema.safeParse(fortyEmojis).success).toBe(true);
    expect(profileNameSchema.safeParse(`${fortyEmojis}😀`).success).toBe(false);
  });

  it("o limite vale depois de normalizar (espaços a mais não contam)", () => {
    // Depois de colapsar: 38 "a" + 1 espaço + "b" = 40.
    const padded = `  ${"a".repeat(PROFILE_NAME_MAX_LENGTH - 2)}    b  `;
    expect(profileNameSchema.safeParse(padded).success).toBe(true);
  });
});

describe("avatarSchema", () => {
  it("devolve o que o banco guarda: a chave do rosto e o fundo", () => {
    expect(avatarSchema.parse(COMBO)).toEqual({
      face: "11-03-08-02-20-00-00-06",
      bg: "ffd5dc",
    });
  });

  it("descarta chaves a mais do objeto", () => {
    const parsed = avatarSchema.parse({ ...COMBO, userId: "outro", extra: 1 });
    expect(parsed).toEqual({ face: "11-03-08-02-20-00-00-06", bg: "ffd5dc" });
    expect(Object.keys(parsed).sort()).toEqual(["bg", "face"]);
  });

  it("aceita o mínimo e o máximo de cada parte", () => {
    for (const part of AVATAR_PARTS) {
      const min = part.optional ? 0 : 1;
      for (const value of [min, part.count]) {
        const parsed = avatarSchema.safeParse({ ...COMBO, [part.key]: value });
        expect(parsed.success, `${part.key}=${value}`).toBe(true);
      }
    }
  });

  it("recusa cada parte fora do catálogo: abaixo, acima, fracionário, texto e nulo", () => {
    for (const part of AVATAR_PARTS) {
      const below = part.optional ? -1 : 0;
      for (const value of [below, part.count + 1, 1.5, "1", null, Number.NaN]) {
        const parsed = avatarSchema.safeParse({ ...COMBO, [part.key]: value });
        expect(parsed.success, `${part.key}=${String(value)}`).toBe(false);
        expect(parsed.error?.issues[0]?.message).toBe(AVATAR_INVALID_MESSAGE);
      }
    }
  });

  it("as partes obrigatórias não aceitam 0; barba e óculos aceitam", () => {
    for (const part of AVATAR_PARTS) {
      const parsed = avatarSchema.safeParse({ ...COMBO, [part.key]: 0 });
      expect(parsed.success, part.key).toBe(part.optional);
    }
  });

  it("recusa parte ausente", () => {
    for (const part of AVATAR_PARTS) {
      const { [part.key]: _removed, ...rest } = COMBO;
      expect(avatarSchema.safeParse(rest).success, part.key).toBe(false);
    }
  });

  it("recusa fundo fora da paleta, com '#', em maiúsculas, vazio e ausente", () => {
    for (const bg of ["000000", "#ffd5dc", "FFD5DC", "ffd5d", "", null, 7]) {
      expect(avatarSchema.safeParse({ ...COMBO, bg }).success, String(bg)).toBe(
        false,
      );
    }
    const { bg: _bg, ...withoutBg } = COMBO;
    expect(avatarSchema.safeParse(withoutBg).success).toBe(false);
  });

  it("aceita cada fundo da paleta", () => {
    for (const bg of AVATAR_BG_PALETTE) {
      expect(avatarSchema.safeParse({ ...COMBO, bg }).success, bg).toBe(true);
    }
  });

  it("recusa o que nem é objeto, e a chave do banco no lugar do objeto", () => {
    for (const value of [
      null,
      undefined,
      42,
      "11-03-08-02-20-00-00-06",
      [],
      { face: "11-03-08-02-20-00-00-06", bg: "ffd5dc" },
    ]) {
      expect(avatarSchema.safeParse(value).success, String(value)).toBe(false);
    }
  });
});

describe("saveProfileSchema", () => {
  it("aceita nome e avatar", () => {
    expect(saveProfileSchema.parse({ name: " Ana ", avatar: COMBO })).toEqual({
      name: "Ana",
      avatar: { face: "11-03-08-02-20-00-00-06", bg: "ffd5dc" },
    });
  });

  it("aceita `avatar: null` (sem avatar: a equipe vê as iniciais)", () => {
    expect(saveProfileSchema.parse({ name: "Ana", avatar: null })).toEqual({
      name: "Ana",
      avatar: null,
    });
  });

  it("`avatar` ausente não vale: a tela sempre diz o que quer", () => {
    expect(errorsOf({ name: "Ana" })).toHaveProperty("avatar");
  });

  it("nome inválido aparece no campo `name`", () => {
    expect(errorsOf({ name: "  ", avatar: null })).toEqual({
      name: PROFILE_NAME_REQUIRED_MESSAGE,
    });
    expect(errorsOf({ name: "a".repeat(41), avatar: null })).toEqual({
      name: PROFILE_NAME_TOO_LONG_MESSAGE,
    });
  });

  it("avatar inválido aparece no campo `avatar`", () => {
    expect(errorsOf({ name: "Ana", avatar: { ...COMBO, hair: 31 } })).toEqual({
      avatar: AVATAR_INVALID_MESSAGE,
    });
  });

  it("nome e avatar inválidos juntos: os dois campos", () => {
    const errors = errorsOf({ name: "", avatar: { ...COMBO, bg: "000000" } });
    expect(Object.keys(errors).sort()).toEqual(["avatar", "name"]);
  });

  it("não tem campo de id: um `userId` na entrada é descartado", () => {
    const parsed = saveProfileSchema.parse({
      name: "Ana",
      avatar: null,
      userId: "outra-pessoa",
      id: "outra-pessoa",
    });
    expect(Object.keys(parsed).sort()).toEqual(["avatar", "name"]);
  });

  it("entrada que nem é objeto é recusada", () => {
    for (const value of [null, undefined, 42, "texto", []]) {
      expect(saveProfileSchema.safeParse(value).success, String(value)).toBe(
        false,
      );
    }
  });
});

describe("saveAvatarSchema", () => {
  it("aceita só o avatar, já como o que o banco guarda", () => {
    expect(saveAvatarSchema.parse({ avatar: COMBO })).toEqual({
      avatar: { face: "11-03-08-02-20-00-00-06", bg: "ffd5dc" },
    });
  });

  it("aceita `avatar: null` (remover: a equipe vê as iniciais)", () => {
    expect(saveAvatarSchema.parse({ avatar: null })).toEqual({ avatar: null });
  });

  it("`avatar` ausente ou `undefined` não vale: o diálogo sempre diz o que quer", () => {
    for (const value of [{}, { avatar: undefined }]) {
      expect(saveAvatarSchema.safeParse(value).success).toBe(false);
    }
  });

  it("não pede nome: um nome na entrada é descartado, e o de 41 a 60 caracteres não atrapalha", () => {
    const parsed = saveAvatarSchema.parse({
      avatar: COMBO,
      name: "a".repeat(60),
    });
    expect(Object.keys(parsed)).toEqual(["avatar"]);
  });

  it("avatar fora do catálogo aparece no campo `avatar`", () => {
    for (const avatar of [
      { ...COMBO, hair: 31 },
      { ...COMBO, bg: "000000" },
      { face: "11-03-08-02-20-00-00-06", bg: "ffd5dc" },
      "11-03-08-02-20-00-00-06",
      {},
    ]) {
      const parsed = saveAvatarSchema.safeParse({ avatar });
      expect(parsed.success, JSON.stringify(avatar)).toBe(false);
      expect(
        parsed.error ? firstFieldErrors(parsed.error) : {},
        JSON.stringify(avatar),
      ).toEqual({ avatar: AVATAR_INVALID_MESSAGE });
    }
  });

  it("não tem campo de id: um `userId` na entrada é descartado", () => {
    const parsed = saveAvatarSchema.parse({
      avatar: null,
      userId: "outra-pessoa",
      id: "outra-pessoa",
    });
    expect(Object.keys(parsed)).toEqual(["avatar"]);
  });

  it("entrada que nem é objeto é recusada", () => {
    for (const value of [null, undefined, 42, "texto", []]) {
      expect(saveAvatarSchema.safeParse(value).success, String(value)).toBe(
        false,
      );
    }
  });
});
