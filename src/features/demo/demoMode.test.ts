import { describe, expect, it } from "vitest";

import { DEMO_VISITOR_EMAIL, isDemoEmail } from "./constants";
import { isDemoMode } from "./demoMode";

describe("isDemoMode", () => {
  it("só liga com CLOSERY_DEMO=1 exato", () => {
    expect(isDemoMode({ CLOSERY_DEMO: "1" })).toBe(true);
  });

  it("sem a variável, vazia ou com outro valor, não existe", () => {
    expect(isDemoMode({})).toBe(false);
    expect(isDemoMode({ CLOSERY_DEMO: "" })).toBe(false);
    expect(isDemoMode({ CLOSERY_DEMO: "0" })).toBe(false);
    expect(isDemoMode({ CLOSERY_DEMO: "true" })).toBe(false);
    expect(isDemoMode({ CLOSERY_DEMO: " 1" })).toBe(false);
  });
});

describe("isDemoEmail", () => {
  it("reconhece o domínio reservado, sem diferenciar caixa nem espaços", () => {
    expect(isDemoEmail(DEMO_VISITOR_EMAIL)).toBe(true);
    expect(isDemoEmail("  Ana@CLOSERY-DEMO.EXAMPLE ")).toBe(true);
  });

  it("não confunde com subdomínio nem com domínio parecido", () => {
    expect(isDemoEmail("ana@closery-demo.example.com")).toBe(false);
    expect(isDemoEmail("ana@outro-closery-demo.example")).toBe(false);
    expect(isDemoEmail("ana@exemplo.test")).toBe(false);
    expect(isDemoEmail("")).toBe(false);
  });
});
