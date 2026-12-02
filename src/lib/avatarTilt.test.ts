import { describe, expect, it } from "vitest";

import { avatarTilt } from "./avatarTilt";

describe("avatarTilt", () => {
  it("é estável para a mesma chave e muda entre chaves diferentes", () => {
    expect(avatarTilt("sector:shift:2026-11-20")).toBe(
      avatarTilt("sector:shift:2026-11-20"),
    );
    expect(avatarTilt("outra:chave:2026-11-20")).not.toBe(
      avatarTilt("sector:shift:2026-11-20"),
    );
  });

  it("fica entre -4 e 4 graus, com uma casa decimal", () => {
    for (let i = 0; i < 200; i++) {
      const value = Number.parseFloat(avatarTilt(`linha-${i}`));
      expect(Number.isFinite(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(-4);
      expect(value).toBeLessThanOrEqual(4);
      expect(avatarTilt(`linha-${i}`)).toMatch(/^-?\d(\.\d)?deg$/);
    }
  });

  it("chave vazia e chave muito longa também dão um ângulo válido", () => {
    expect(avatarTilt("")).toMatch(/^-?\d(\.\d)?deg$/);
    const long = avatarTilt("x".repeat(10_000));
    expect(long).toMatch(/^-?\d(\.\d)?deg$/);
    expect(Math.abs(Number.parseFloat(long))).toBeLessThanOrEqual(4);
  });
});
