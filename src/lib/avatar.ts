import "server-only";

import { Avatar, Style } from "@dicebear/core";
import notionists from "@dicebear/styles/notionists.json" with { type: "json" };

// Fundos da arte do avatar: dados do DiceBear, não tokens de interface. É a
// única exceção de cor crua do projeto (ui-tokens.md), e este arquivo é .ts,
// fora do guarda de cor crua dos .tsx.
export const AVATAR_BACKGROUNDS = [
  "#b6e3f4",
  "#ffdfbf",
  "#ffd5dc",
  "#d1d4f9",
] as const;

const style = new Style(notionists);

// ~26 KB por avatar: os caches evitam regerar o mesmo SVG (e recodificar o
// mesmo data URI) a cada render no servidor. A rota de avatar só aceita
// semente conhecida (usuário existente ou arte fixa), então os mapas não
// crescem com semente arbitrária.
const svgCache = new Map<string, string>();
const uriCache = new Map<string, string>();

/**
 * Avatar `notionists` do DiceBear como SVG cru (sem requisição a terceiros).
 * A semente é o id do usuário, para o avatar não mudar quando o nome muda.
 */
export function avatarSvg(seed: string): string {
  if (seed.trim() === "") {
    throw new Error("avatarSvg: a semente não pode ser vazia");
  }
  const cached = svgCache.get(seed);
  if (cached !== undefined) return cached;
  const svg = new Avatar(style, {
    seed,
    backgroundColor: [...AVATAR_BACKGROUNDS],
  }).toString();
  svgCache.set(seed, svg);
  return svg;
}

/**
 * O mesmo avatar como data URI, para o que ainda vai no HTML (sidebar, Início,
 * pilhas). A lista de Passagens usa a rota `/api/avatar/v1/<semente>`.
 */
export function avatarDataUri(seed: string): string {
  if (seed.trim() === "") {
    throw new Error("avatarDataUri: a semente não pode ser vazia");
  }
  const cached = uriCache.get(seed);
  if (cached !== undefined) return cached;
  const uri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(avatarSvg(seed))}`;
  uriCache.set(seed, uri);
  return uri;
}
