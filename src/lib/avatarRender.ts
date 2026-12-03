import { Avatar, Style } from "@dicebear/core";
import notionists from "@dicebear/styles/notionists.json" with { type: "json" };

import { type AvatarCombo, faceKey } from "./avatarParts";

// Sem `server-only` de propósito: o servidor (a rota do avatar) e o editor (client) desenham a mesma
// combinação com o mesmo código. O editor importa este módulo por `import()` dinâmico, para o JSON do
// estilo (grande) ir só no pedaço do editor e não no resto do app.

const style = new Style(notionists);
type AvatarOptions = NonNullable<
  ConstructorParameters<typeof Avatar<typeof style>>[1]
>;

// O DiceBear usa a semente para sorteios e para o sufixo dos ids do SVG. Com todas as partes
// escolhidas e as probabilidades fixas nada é sorteado: a semente constante só estabiliza os ids.
const RENDER_SEED = "closery";

// Cada avatar ocupa cerca de 12 KB; o editor refaz dezenas de prévias a cada escolha. O cache limitado
// evita regerar a mesma combinação sem crescer sem fim numa sessão longa (o mais antigo sai primeiro).
const CACHE_LIMIT = 600;
const svgCache = new Map<string, string>();

function variant(n: number): string {
  return `variant${String(n).padStart(2, "0")}`;
}

/**
 * O avatar da combinação como SVG cru. Opções do DiceBear 10 (conferidas no JSON do estilo):
 * `eyebrows`, `mouth` e `clothes` são o que o protótipo (v9) chamava `brows`, `lips` e `body`; o
 * gesto e o ícone da roupa (`clothesGraphic`) ficam sempre desligados; barba e óculos só entram com
 * probabilidade 100 e a variante escolhida (0 = probabilidade 0).
 */
export function avatarSvgFromCombo(combo: AvatarCombo): string {
  const key = `${faceKey(combo)}|${combo.bg}`;
  const cached = svgCache.get(key);
  if (cached !== undefined) return cached;

  // Os nomes das variantes (`variant01` …) são sempre válidos para o catálogo; o tipo do DiceBear só
  // aceita a união literal, por isso o objeto passa por `Record<string, unknown>`.
  const options: Record<string, unknown> = {
    seed: RENDER_SEED,
    gestureProbability: 0,
    clothesGraphicProbability: 0,
    hairVariant: variant(combo.hair),
    eyesVariant: variant(combo.eyes),
    eyebrowsVariant: variant(combo.brows),
    noseVariant: variant(combo.nose),
    mouthVariant: variant(combo.lips),
    clothesVariant: variant(combo.body),
    ...(combo.beard === 0
      ? { beardProbability: 0 }
      : { beardProbability: 100, beardVariant: variant(combo.beard) }),
    ...(combo.glasses === 0
      ? { glassesProbability: 0 }
      : { glassesProbability: 100, glassesVariant: variant(combo.glasses) }),
    backgroundColor: [combo.bg],
  };
  const svg = new Avatar(style, options as AvatarOptions).toString();

  if (svgCache.size >= CACHE_LIMIT) {
    const oldest = svgCache.keys().next();
    if (!oldest.done) svgCache.delete(oldest.value);
  }
  svgCache.set(key, svg);
  return svg;
}

/** O mesmo avatar como data URI, para o `<img>` do editor (a prévia dos tiles). */
export function avatarDataUriFromCombo(combo: AvatarCombo): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(avatarSvgFromCombo(combo))}`;
}
