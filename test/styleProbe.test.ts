import { describe, expect, it } from "vitest";

import {
  compositeOver,
  contrastRatio,
  flattenBackground,
  hasRing,
  parseCssColor,
} from "./styleProbe";

describe("parseCssColor", () => {
  it("lê rgb, rgba e color(srgb) como o Chromium devolve", () => {
    expect(parseCssColor("rgb(28, 27, 25)")).toEqual([28, 27, 25, 1]);
    expect(parseCssColor("rgba(0, 0, 0, 0.35)")).toEqual([0, 0, 0, 0.35]);
    expect(parseCssColor("rgba(0, 0, 0, 0)")).toEqual([0, 0, 0, 0]);
    expect(parseCssColor("color(srgb 1 0 0 / 0.5)")).toEqual([255, 0, 0, 0.5]);
    expect(parseCssColor("  rgb(1,2,3)  ")).toEqual([1, 2, 3, 1]);
  });

  it("lança para o que não é cor (nunca devolve NaN em silêncio)", () => {
    expect(() => parseCssColor("transparent")).toThrow(
      'cor não reconhecida: "transparent"',
    );
    expect(() => parseCssColor("")).toThrow("cor não reconhecida");
    expect(() => parseCssColor("oklch(0.5 0.1 200)")).toThrow(
      "cor não reconhecida",
    );
  });
});

describe("compositeOver e flattenBackground", () => {
  it("alfa 1 cobre o fundo e alfa 0 deixa o fundo", () => {
    expect(compositeOver([10, 20, 30, 1], [200, 200, 200, 1])).toEqual([
      10, 20, 30, 1,
    ]);
    expect(compositeOver([10, 20, 30, 0], [200, 100, 50, 1])).toEqual([
      200, 100, 50, 1,
    ]);
  });

  it("meio a meio sobre branco dá o cinza do meio", () => {
    const [r, g, b, a] = compositeOver([0, 0, 0, 0.5], [255, 255, 255, 1]);
    expect([r, g, b, a]).toEqual([127.5, 127.5, 127.5, 1]);
  });

  it("compõe da raiz até o elemento: o bloco rgba sobre o cartão opaco; sem nada por baixo, é branco", () => {
    const [r, g, b, a] = flattenBackground([
      "rgba(196, 120, 0, 0.24)",
      "rgb(179, 166, 230)",
      "rgba(0, 0, 0, 0)",
    ]);
    expect(r).toBeCloseTo(183.08, 5);
    expect(g).toBeCloseTo(154.96, 5);
    expect(b).toBeCloseTo(174.8, 5);
    expect(a).toBe(1);
    expect(flattenBackground(["rgba(0, 0, 0, 0)"])).toEqual([255, 255, 255, 1]);
    expect(flattenBackground([])).toEqual([255, 255, 255, 1]);
  });
});

describe("contrastRatio", () => {
  it("preto sobre branco é 21 e igual sobre igual é 1, nos dois sentidos", () => {
    expect(contrastRatio([0, 0, 0, 1], [255, 255, 255, 1])).toBeCloseTo(21, 5);
    expect(contrastRatio([255, 255, 255, 1], [0, 0, 0, 1])).toBeCloseTo(21, 5);
    expect(contrastRatio([9, 9, 9, 1], [9, 9, 9, 1])).toBeCloseTo(1, 5);
  });

  it("o texto com alfa é composto sobre o fundo antes de medir (preto a 50% sobre branco)", () => {
    expect(contrastRatio([0, 0, 0, 0.5], [255, 255, 255, 1])).toBeCloseTo(
      3.98,
      1,
    );
  });

  it("a tinta do bloco 'Não confirmada' sobre o lilás passa de 4,5 (contraste.md: 5,21)", () => {
    const background = flattenBackground([
      "rgba(196, 120, 0, 0.24)",
      "rgb(179, 166, 230)",
    ]);
    const ratio = contrastRatio(parseCssColor("rgb(69, 43, 0)"), background);
    expect(ratio).toBeGreaterThan(5.1);
    expect(ratio).toBeLessThan(5.3);
  });
});

describe("hasRing", () => {
  const ink = "rgb(28, 27, 25)";
  const none = {
    boxShadow: "none",
    outlineStyle: "none",
    outlineWidth: "0px",
    outlineColor: ink,
  };

  it("reconhece o anel de 2px por box-shadow, mesmo entre outras sombras", () => {
    expect(
      hasRing({ ...none, boxShadow: "rgb(28, 27, 25) 0px 0px 0px 2px" }, ink),
    ).toBe(true);
    expect(
      hasRing(
        {
          ...none,
          boxShadow:
            "rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgb(28, 27, 25) 0px 0px 0px 2px",
        },
        ink,
      ),
    ).toBe(true);
  });

  it("reconhece o contorno sólido de 2px da mesma cor", () => {
    expect(
      hasRing(
        {
          ...none,
          outlineStyle: "solid",
          outlineWidth: "2px",
          outlineColor: ink,
        },
        ink,
      ),
    ).toBe(true);
  });

  it("recusa sem anel, de outra cor, de outra largura e a sombra de elevação", () => {
    expect(hasRing(none, ink)).toBe(false);
    expect(
      hasRing({ ...none, boxShadow: "rgb(255, 0, 0) 0px 0px 0px 2px" }, ink),
    ).toBe(false);
    expect(
      hasRing({ ...none, boxShadow: "rgb(28, 27, 25) 0px 0px 0px 3px" }, ink),
    ).toBe(false);
    expect(
      hasRing({ ...none, boxShadow: "rgb(28, 27, 25) 0px 16px 40px 0px" }, ink),
    ).toBe(false);
    expect(
      hasRing(
        {
          ...none,
          outlineStyle: "solid",
          outlineWidth: "3px",
          outlineColor: ink,
        },
        ink,
      ),
    ).toBe(false);
    expect(
      hasRing(
        {
          ...none,
          outlineStyle: "solid",
          outlineWidth: "2px",
          outlineColor: "rgb(1, 2, 3)",
        },
        ink,
      ),
    ).toBe(false);
    expect(hasRing({ ...none, outlineWidth: "2px" }, ink)).toBe(false);
  });
});
