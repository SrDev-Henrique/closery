import { describe, expect, it } from "vitest";

import {
  AVATAR_BG_PALETTE,
  AVATAR_PARTS,
  type AvatarCombo,
  type AvatarPartKey,
} from "./avatarParts";
import { avatarDataUriFromCombo, avatarSvgFromCombo } from "./avatarRender";

const BASE: AvatarCombo = {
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

// O id que o DiceBear dá a cada parte desenhada no SVG: `<componente>-variantNN-<hash>`.
// O componente do DiceBear 10 nem sempre tem o nome da parte do catálogo.
const COMPONENT_OF: Record<AvatarPartKey, string> = {
  hair: "hair",
  eyes: "eyes",
  brows: "eyebrows",
  nose: "nose",
  lips: "mouth",
  beard: "beard",
  glasses: "glasses",
  body: "clothes",
};

function variantId(part: AvatarPartKey, n: number): string {
  return `id="${COMPONENT_OF[part]}-variant${String(n).padStart(2, "0")}-`;
}

describe("avatarSvgFromCombo", () => {
  it("devolve o SVG cru, com o fundo escolhido", () => {
    const svg = avatarSvgFromCombo(BASE);
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain("</svg>");
    expect(svg).toContain('fill="#ffd5dc"');
  });

  it("é determinístico: a mesma combinação dá exatamente o mesmo SVG", () => {
    expect(avatarSvgFromCombo(BASE)).toBe(avatarSvgFromCombo({ ...BASE }));
  });

  it("não depende de sorteio: duas instâncias do módulo dão o mesmo SVG", async () => {
    const first = avatarSvgFromCombo({ ...BASE, hair: 17, bg: "9fd8cb" });
    const { vi } = await import("vitest");
    vi.resetModules();
    const other = await import("./avatarRender");
    expect(other.avatarSvgFromCombo({ ...BASE, hair: 17, bg: "9fd8cb" })).toBe(
      first,
    );
  });

  it("nunca desenha o gesto nem o ícone da roupa (as probabilidades ficam em 0)", () => {
    for (const combo of [BASE, { ...BASE, beard: 4, glasses: 2 }]) {
      const svg = avatarSvgFromCombo(combo);
      expect(svg).not.toContain('id="gesture-');
      expect(svg).not.toContain('id="clothesGraphic-');
    }
  });

  describe.each(AVATAR_PARTS)("a parte $key", ({ key, count, optional }) => {
    const values = Array.from({ length: count }, (_, i) => i + 1);

    it(`cada uma das ${count} variantes desenha um SVG diferente`, () => {
      const svgs = values.map((n) => avatarSvgFromCombo({ ...BASE, [key]: n }));
      expect(new Set(svgs).size).toBe(count);
    });

    it("a variante escolhida (primeira, do meio e última) é a que aparece no SVG", () => {
      for (const n of [1, Math.ceil(count / 2), count]) {
        const svg = avatarSvgFromCombo({ ...BASE, [key]: n });
        expect(svg, `${key} = ${n}`).toContain(variantId(key, n));
      }
    });

    it("trocar só esta parte não troca as outras", () => {
      const before = avatarSvgFromCombo(BASE);
      const after = avatarSvgFromCombo({
        ...BASE,
        [key]: BASE[key] === 1 ? 2 : 1,
      });
      expect(after).not.toBe(before);
      for (const other of AVATAR_PARTS) {
        if (other.key === key || BASE[other.key] === 0) continue;
        expect(after, `${other.key} sumiu ao trocar ${key}`).toContain(
          variantId(other.key, BASE[other.key]),
        );
      }
    });

    if (optional) {
      it("'sem' (0) tira a parte do SVG, e qualquer variante a põe", () => {
        const none = avatarSvgFromCombo({ ...BASE, [key]: 0 });
        expect(none).not.toContain(`id="${COMPONENT_OF[key]}-`);
        for (const n of values) {
          expect(avatarSvgFromCombo({ ...BASE, [key]: n })).toContain(
            `id="${COMPONENT_OF[key]}-`,
          );
        }
        // 'Sem' é diferente de qualquer variante.
        expect(
          values.every(
            (n) => avatarSvgFromCombo({ ...BASE, [key]: n }) !== none,
          ),
        ).toBe(true);
      });
    }
  });

  it("barba e óculos juntos: as duas partes aparecem", () => {
    const svg = avatarSvgFromCombo({ ...BASE, beard: 12, glasses: 11 });
    expect(svg).toContain(variantId("beard", 12));
    expect(svg).toContain(variantId("glasses", 11));
  });

  it("sem barba e sem óculos (o padrão do protótipo) nenhuma das duas aparece", () => {
    const svg = avatarSvgFromCombo(BASE);
    expect(svg).not.toContain('id="beard-');
    expect(svg).not.toContain('id="glasses-');
  });

  it.each(AVATAR_BG_PALETTE)("o fundo %s aparece e os outros 15 não", (bg) => {
    const svg = avatarSvgFromCombo({ ...BASE, bg });
    expect(svg).toContain(`fill="#${bg}"`);
    const others = AVATAR_BG_PALETTE.filter((other) => other !== bg);
    // Um fundo só: a cor de nenhum outro da paleta vira o fundo deste avatar.
    expect(
      others.filter((other) =>
        svg.includes(`<rect width="1744" height="1744" fill="#${other}"`),
      ),
    ).toEqual([]);
  });

  it("os 16 fundos desenham 16 SVGs diferentes", () => {
    const svgs = AVATAR_BG_PALETTE.map((bg) =>
      avatarSvgFromCombo({ ...BASE, bg }),
    );
    expect(new Set(svgs).size).toBe(16);
  });

  it("o SVG não chama nada de fora (sem imagem externa, script ou link)", () => {
    const svg = avatarSvgFromCombo({ ...BASE, beard: 3, glasses: 1 });
    expect(svg).not.toMatch(/<script|<image|<foreignObject|xlink:href="http/i);
  });

  it("continua certo depois de muitas combinações (o cache limitado descarta o mais antigo, não o resultado)", () => {
    const first = avatarSvgFromCombo(BASE);
    for (let hair = 1; hair <= 30; hair++) {
      for (let eyes = 1; eyes <= 5; eyes++) {
        for (let brows = 1; brows <= 5; brows++) {
          avatarSvgFromCombo({ ...BASE, hair, eyes, brows, body: 9 });
        }
      }
    }
    // 750 combinações passaram: a primeira já saiu do cache e é redesenhada igual.
    expect(avatarSvgFromCombo(BASE)).toBe(first);
  });
});

describe("avatarDataUriFromCombo", () => {
  it("é um data URI de SVG que decodifica para o mesmo SVG", () => {
    const uri = avatarDataUriFromCombo(BASE);
    expect(uri.startsWith("data:image/svg+xml;charset=utf-8,")).toBe(true);
    expect(decodeURIComponent(uri.slice(uri.indexOf(",") + 1))).toBe(
      avatarSvgFromCombo(BASE),
    );
  });

  it("combinações diferentes dão URIs diferentes", () => {
    expect(avatarDataUriFromCombo(BASE)).not.toBe(
      avatarDataUriFromCombo({ ...BASE, bg: "c0aede" }),
    );
  });
});
