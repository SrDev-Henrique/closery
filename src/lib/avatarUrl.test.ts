import { describe, expect, it } from "vitest";

import {
  AVATAR_ART_SEEDS,
  AVATAR_SEED_PATTERN,
  avatarUrl,
  avatarVersionOf,
} from "./avatarUrl";

describe("avatarUrl", () => {
  it("monta o caminho versionado com a semente", () => {
    expect(avatarUrl("a1b2c3d4e5f60718293a4b5c6d7e8f90")).toBe(
      "/api/avatar/v2/a1b2c3d4e5f60718293a4b5c6d7e8f90",
    );
  });

  it("codifica o que não é seguro num segmento de caminho", () => {
    expect(avatarUrl("a b/c")).toBe("/api/avatar/v2/a%20b%2Fc");
  });

  it("a versão vira o parâmetro ?v= (codificada); sem versão ou vazia, o caminho não muda", () => {
    expect(avatarUrl("abc", "11-03-08-02-20-00-00-06-ffd5dc")).toBe(
      "/api/avatar/v2/abc?v=11-03-08-02-20-00-00-06-ffd5dc",
    );
    expect(avatarUrl("abc", "a b&c")).toBe("/api/avatar/v2/abc?v=a%20b%26c");
    expect(avatarUrl("abc", undefined)).toBe("/api/avatar/v2/abc");
    expect(avatarUrl("abc", "")).toBe("/api/avatar/v2/abc");
  });

  it("a semente vazia lança mesmo com versão", () => {
    expect(() => avatarUrl(" ", "v1")).toThrow();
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
    expect(avatarUrl(seed)).toBe(`/api/avatar/v2/${seed}`);
  });
});

describe("avatarVersionOf", () => {
  it("com avatar montado, a versão é o rosto e o fundo: muda só quando a combinação muda", () => {
    const face = "11-03-08-02-20-00-00-06";
    const version = avatarVersionOf("Ana Teste", face, "ffd5dc");
    expect(version).toBe(`${face}-ffd5dc`);
    // O nome não entra: o avatar montado não o desenha.
    expect(avatarVersionOf("Outro Nome", face, "ffd5dc")).toBe(version);
    expect(avatarVersionOf("Ana Teste", face, "c0aede")).not.toBe(version);
    expect(
      avatarVersionOf("Ana Teste", "11-03-08-02-20-00-00-07", "ffd5dc"),
    ).not.toBe(version);
  });

  it("sem avatar, a versão são as iniciais: trocar o nome muda a imagem e a versão; trocar para outro nome com as mesmas iniciais, não", () => {
    expect(avatarVersionOf("Ana Teste", null, null)).toBe("i-AT");
    expect(avatarVersionOf("Ana Tavares", null, null)).toBe("i-AT");
    expect(avatarVersionOf("Bruno Teste", null, null)).toBe("i-BT");
    expect(avatarVersionOf("", null, null)).toBe("i-");
  });

  it("rosto ou fundo faltando (só um dos dois) é tratado como sem avatar", () => {
    expect(avatarVersionOf("Ana Teste", "11-03-08-02-20-00-00-06", null)).toBe(
      "i-AT",
    );
    expect(avatarVersionOf("Ana Teste", undefined, "ffd5dc")).toBe("i-AT");
  });
});

describe("AVATAR_SEED_PATTERN", () => {
  it.each([
    "a",
    "vazio-lilac",
    "0e3a7b6c-1d2f-4a5b-8c9d-0123456789ab",
    "a_B-9",
    "a.b",
    "demo-nome.sobrenome",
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
    ".a",
    "a..b",
    ".",
    "..",
    "%41",
    "a\n",
  ])("recusa %j", (seed) => {
    expect(AVATAR_SEED_PATTERN.test(seed)).toBe(false);
  });
});
