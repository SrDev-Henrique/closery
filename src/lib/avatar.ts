import "server-only";

import { Avatar, Style } from "@dicebear/core";
import notionists from "@dicebear/styles/notionists.json" with { type: "json" };

import { AVATAR_ART_SEEDS } from "./avatarUrl";
import { initialsOf } from "./names";

// Este módulo cuida do que NÃO é o avatar montado por uma pessoa: a arte fixa dos vazios (`vazio-*`,
// sorteada pela semente, como sempre foi) e o SVG de iniciais de quem ainda não montou o avatar. O
// avatar das pessoas é desenhado de uma combinação, em src/lib/avatarRender.ts.

// Fundos da arte dos vazios: dados do DiceBear, não tokens de interface. É a única exceção de cor
// crua do projeto (ui-tokens.md), e este arquivo é .ts, fora do guarda de cor crua dos .tsx.
export const AVATAR_BACKGROUNDS = [
  "#b6e3f4",
  "#ffdfbf",
  "#ffd5dc",
  "#d1d4f9",
] as const;

const style = new Style(notionists);

// ~10 a 19 KB por arte; são só três e a rota só aceita as sementes da lista, então o mapa não cresce.
const artCache = new Map<string, string>();

export type AvatarArtSeed = (typeof AVATAR_ART_SEEDS)[number];

export function isAvatarArtSeed(seed: string): seed is AvatarArtSeed {
  return (AVATAR_ART_SEEDS as readonly string[]).includes(seed);
}

/** A arte fixa de um vazio como SVG cru. Semente que não é de arte lança erro. */
export function avatarArtSvg(seed: AvatarArtSeed): string {
  if (!isAvatarArtSeed(seed)) {
    throw new Error("avatarArtSvg: semente de arte desconhecida");
  }
  const cached = artCache.get(seed);
  if (cached !== undefined) return cached;
  const svg = new Avatar(style, {
    seed,
    backgroundColor: [...AVATAR_BACKGROUNDS],
  }).toString();
  artCache.set(seed, svg);
  return svg;
}

// O tile de quem não montou avatar: iniciais sobre um fundo neutro. SVG numa `<img>` não lê as
// variáveis de tema da página, então as cores são fixas (as do `e8e4dc` da paleta e a tinta escura).
const INITIALS_BACKGROUND = "#e8e4dc";
const INITIALS_INK = "#2b2a27";

function escapeXml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

// O XML 1.0 não aceita os caracteres de controle C0 (só tab, quebra de linha e retorno de carro; a tabulação
// vertical e o salto de página também ficam aqui, porque são espaço e o `initialsOf` os descarta), U+FFFE,
// U+FFFF nem metade de par substituto. Um deles nas iniciais deixaria o SVG malformado e o navegador mostraria a
// imagem quebrada. O nome vem de um campo de texto livre e o `escapeXml` não cobre isso.
function isXmlSafe(char: string): boolean {
  const code = char.codePointAt(0) ?? 0;
  const whitespace = code >= 0x09 && code <= 0x0d;
  const control = code < 0x20 && !whitespace;
  const surrogate = code >= 0xd800 && code <= 0xdfff;
  return !control && !surrogate && code !== 0xfffe && code !== 0xffff;
}

function stripXmlUnsafe(text: string): string {
  return Array.from(text).filter(isXmlSafe).join("");
}

/** O SVG de iniciais (até duas letras) do nome; sem nome, um "?" para o tile nunca ficar vazio. */
export function initialsSvg(name: string): string {
  const letters = initialsOf(stripXmlUnsafe(name)) || "?";
  const initials = escapeXml(letters);
  // O tamanho da letra acompanha a quantidade: uma ou duas letras cabem no tile de 100 por 100.
  const fontSize = Array.from(letters).length > 1 ? 40 : 48;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${INITIALS_BACKGROUND}"/><text x="50" y="50" text-anchor="middle" dominant-baseline="central" fill="${INITIALS_INK}" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-weight="800" font-size="${fontSize}">${initials}</text></svg>`;
}
