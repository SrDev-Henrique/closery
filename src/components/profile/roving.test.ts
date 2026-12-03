import { describe, expect, it } from "vitest";

import { rovingTarget } from "./roving";

const free = [false, false, false, false];

describe("rovingTarget", () => {
  it("direita e baixo andam para a frente; esquerda e cima, para trás", () => {
    expect(rovingTarget("ArrowRight", 1, free)).toBe(2);
    expect(rovingTarget("ArrowDown", 1, free)).toBe(2);
    expect(rovingTarget("ArrowLeft", 1, free)).toBe(0);
    expect(rovingTarget("ArrowUp", 1, free)).toBe(0);
  });

  it("dá a volta nas pontas", () => {
    expect(rovingTarget("ArrowRight", 3, free)).toBe(0);
    expect(rovingTarget("ArrowLeft", 0, free)).toBe(3);
  });

  it("Home e End vão ao primeiro e ao último habilitados", () => {
    expect(rovingTarget("Home", 2, free)).toBe(0);
    expect(rovingTarget("End", 1, free)).toBe(3);
    expect(rovingTarget("Home", 2, [true, false, false, false])).toBe(1);
    expect(rovingTarget("End", 1, [false, false, false, true])).toBe(2);
  });

  it("pula o desabilitado (a cor em uso), também na volta", () => {
    const disabled = [false, true, true, false];
    expect(rovingTarget("ArrowRight", 0, disabled)).toBe(3);
    expect(rovingTarget("ArrowLeft", 3, disabled)).toBe(0);
    expect(rovingTarget("ArrowRight", 3, disabled)).toBe(0);
  });

  it("nas abas (axis horizontal) cima e baixo não navegam", () => {
    expect(rovingTarget("ArrowDown", 1, free, "horizontal")).toBeNull();
    expect(rovingTarget("ArrowUp", 1, free, "horizontal")).toBeNull();
    expect(rovingTarget("ArrowRight", 1, free, "horizontal")).toBe(2);
  });

  it("tecla que não é de navegação: null", () => {
    expect(rovingTarget("Enter", 1, free)).toBeNull();
    expect(rovingTarget("a", 1, free)).toBeNull();
  });

  it("grupo vazio ou sem nada habilitado: null, sem laço", () => {
    expect(rovingTarget("ArrowRight", 0, [])).toBeNull();
    expect(rovingTarget("ArrowRight", 0, [true, true])).toBeNull();
    expect(rovingTarget("Home", 0, [true, true])).toBeNull();
  });

  it("um só habilitado: a seta volta para ele mesmo", () => {
    expect(rovingTarget("ArrowRight", 1, [true, false, true])).toBe(1);
  });
});
