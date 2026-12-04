import { describe, expect, it } from "vitest";

import { bearerMatches, hasUsableSecret } from "./cronAuth";

describe("bearerMatches", () => {
  it("só o cabeçalho exato `Bearer <segredo>` passa", () => {
    expect(bearerMatches("Bearer abc123", "abc123")).toBe(true);
  });

  it.each([
    ["ausente", null],
    ["vazio", ""],
    ["só o esquema", "Bearer"],
    ["o segredo sem o esquema", "abc123"],
    ["esquema em minúsculas", "bearer abc123"],
    ["outro esquema", "Basic abc123"],
    ["segredo parecido", "Bearer abc124"],
    ["mais curto", "Bearer abc12"],
    ["mais longo", "Bearer abc1234"],
    ["muito mais longo (não pode lançar)", `Bearer ${"a".repeat(10_000)}`],
  ])("%s não passa", (_label, header) => {
    expect(bearerMatches(header, "abc123")).toBe(false);
  });

  it("comprimentos diferentes não lançam (a comparação em tempo constante é sobre o hash dos dois lados)", () => {
    expect(() =>
      bearerMatches("x", "um-segredo-bem-mais-comprido"),
    ).not.toThrow();
  });
});

describe("hasUsableSecret", () => {
  it("segredo de verdade vale", () => {
    expect(hasUsableSecret("abc123")).toBe(true);
  });

  it.each([
    ["ausente", undefined],
    ["vazio", ""],
    ["só espaços", "  \t "],
  ])("%s não vale", (_label, secret) => {
    expect(hasUsableSecret(secret)).toBe(false);
  });
});
