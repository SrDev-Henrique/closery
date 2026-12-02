import { describe, expect, it } from "vitest";

import { AVATAR_ART_SEEDS, AVATAR_SEED_PATTERN, avatarUrl } from "./avatarUrl";

describe("avatarUrl", () => {
  it("monta o caminho versionado com a semente", () => {
    expect(avatarUrl("a1b2c3d4e5f60718293a4b5c6d7e8f90")).toBe(
      "/api/avatar/v1/a1b2c3d4e5f60718293a4b5c6d7e8f90",
    );
  });

  it("codifica o que não é seguro num segmento de caminho", () => {
    expect(avatarUrl("a b/c")).toBe("/api/avatar/v1/a%20b%2Fc");
  });

  it.each([
    "",
    "   ",
    "\n\t",
  ])("semente vazia (%j) lança erro claro", (seed) => {
    expect(() => avatarUrl(seed)).toThrow(
      "avatarUrl: a semente não pode ser vazia",
    );
  });

  it("as sementes fixas de arte dos vazios existem, sem repetição, e casam com o padrão da rota", () => {
    expect(AVATAR_ART_SEEDS).toEqual([
      "vazio-lilac",
      "vazio-itens",
      "vazio-turnos",
    ]);
    expect(new Set(AVATAR_ART_SEEDS).size).toBe(AVATAR_ART_SEEDS.length);
    for (const seed of AVATAR_ART_SEEDS) {
      expect(AVATAR_SEED_PATTERN.test(seed)).toBe(true);
    }
  });

  it.each([
    "vazio-itens",
    "vazio-turnos",
  ])("avatarUrl monta o caminho da arte %s", (seed) => {
    expect(avatarUrl(seed)).toBe(`/api/avatar/v1/${seed}`);
  });
});

describe("AVATAR_SEED_PATTERN", () => {
  it.each([
    "a",
    "vazio-lilac",
    "0e3a7b6c-1d2f-4a5b-8c9d-0123456789ab",
    "a_B-9",
    "x".repeat(64),
  ])("aceita %s", (seed) => {
    expect(AVATAR_SEED_PATTERN.test(seed)).toBe(true);
  });

  it.each([
    "",
    "x".repeat(65),
    "a b",
    "ação",
    "../etc",
    "a/b",
    "a.b",
    "%41",
    "a\n",
  ])("recusa %j", (seed) => {
    expect(AVATAR_SEED_PATTERN.test(seed)).toBe(false);
  });
});
