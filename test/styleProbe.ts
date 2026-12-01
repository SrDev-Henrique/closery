// Provas de estilo do E2E (spec §9), puras: o navegador devolve cor, sombra e contorno como texto, e o contraste e o anel se
// conferem aqui, testados em test/styleProbe.test.ts. O Vitest (jsdom, sem o CSS do Tailwind) prova comportamento; cor, foco,
// tamanho e posição se provam no E2E pelo estilo computado. O que lê a página fica em e2e/estilo.ts.

export type Rgba = readonly [number, number, number, number];
export type RingStyle = {
  boxShadow: string;
  outlineStyle: string;
  outlineWidth: string;
  outlineColor: string;
};

const RGB =
  /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/;
const SRGB =
  /^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+%?))?\s*\)$/;

function alphaOf(raw: string | undefined): number {
  if (raw === undefined) return 1;
  return raw.endsWith("%") ? Number(raw.slice(0, -1)) / 100 : Number(raw);
}

/** `rgb(…)`, `rgba(…)` ou `color(srgb …)` (o que o Chromium devolve do estilo computado). Lança para outra coisa. */
export function parseCssColor(css: string): Rgba {
  const text = css.trim();
  const rgb = RGB.exec(text);
  if (rgb) {
    return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), alphaOf(rgb[4])];
  }
  const srgb = SRGB.exec(text);
  if (srgb) {
    return [
      Math.round(Number(srgb[1]) * 255),
      Math.round(Number(srgb[2]) * 255),
      Math.round(Number(srgb[3]) * 255),
      alphaOf(srgb[4]),
    ];
  }
  throw new Error(`cor não reconhecida: "${css}"`);
}

/** `top` desenhada sobre `below` (a composição de alfa de sempre). */
export function compositeOver(top: Rgba, below: Rgba): Rgba {
  const alpha = top[3] + below[3] * (1 - top[3]);
  if (alpha === 0) return [0, 0, 0, 0];
  const channel = (index: 0 | 1 | 2) =>
    (top[index] * top[3] + below[index] * below[3] * (1 - top[3])) / alpha;
  return [channel(0), channel(1), channel(2), alpha];
}

/**
 * O fundo real de um elemento: as camadas de `background-color` do elemento até a raiz (`layers[0]` é o elemento),
 * compostas da raiz para o elemento sobre o branco.
 */
export function flattenBackground(layers: readonly string[]): Rgba {
  let base: Rgba = [255, 255, 255, 1];
  for (const layer of [...layers].reverse()) {
    base = compositeOver(parseCssColor(layer), base);
  }
  return base;
}

function linear(channel: number): number {
  const value = channel / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function luminance(color: Rgba): number {
  return (
    0.2126 * linear(color[0]) +
    0.7152 * linear(color[1]) +
    0.0722 * linear(color[2])
  );
}

/** Contraste WCAG 2.x do texto `foreground` (o alfa é composto sobre o fundo) contra o fundo opaco `background`. */
export function contrastRatio(foreground: Rgba, background: Rgba): number {
  const text = compositeOver(foreground, background);
  const a = luminance(text);
  const b = luminance(background);
  const [light, dark] = a >= b ? [a, b] : [b, a];
  return (light + 0.05) / (dark + 0.05);
}

/**
 * O campo mostra o anel de foco: `box-shadow` com a cor do token a 0 0 0 {width}px, ou contorno sólido dessa largura e cor.
 * `color` é o valor resolvido do token (`rgb(…)`), como o navegador o devolve.
 */
export function hasRing(style: RingStyle, color: string, widthPx = 2): boolean {
  const shadow = style.boxShadow.includes(`${color} 0px 0px 0px ${widthPx}px`);
  const outline =
    style.outlineStyle !== "none" &&
    style.outlineWidth === `${widthPx}px` &&
    style.outlineColor === color;
  return shadow || outline;
}
