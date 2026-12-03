// O token dos Tweaks: o painel do app visual o manda no cabeçalho `x-tweaks-token` e o processo local
// (`bun run visual:tweaks`) só atende quem o traz. Os dois lados o calculam do mesmo segredo, o do Better Auth do
// ambiente visual (`<sdd>/visual-db/secret`, gerado pelo env.sh): sha256("closery-tweaks:" + segredo) em hex, os
// 32 primeiros caracteres. O env.sh calcula igual (um `node -e`) e exporta VISUAL_TWEAKS_TOKEN para o app; o teste
// test/visual/tweaksToken.test.ts confere que os dois dão o mesmo valor. O segredo nunca é impresso.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { VISUAL_DB_FILES, visualDbDir } from "./paths.mjs";

export const TWEAKS_TOKEN_PREFIX = "closery-tweaks:";
export const TWEAKS_TOKEN_LENGTH = 32;
export const MISSING_SECRET =
  "segredo do ambiente visual ausente: suba o app visual uma vez (bun run visual:app)";

/**
 * O token de um segredo. Lança com segredo vazio (um token de segredo nenhum seria público).
 * @param {string} secret
 * @returns {string} 32 caracteres hexadecimais
 */
export function tweaksToken(secret) {
  if (typeof secret !== "string" || secret === "") {
    throw new Error(MISSING_SECRET);
  }
  return createHash("sha256")
    .update(`${TWEAKS_TOKEN_PREFIX}${secret}`)
    .digest("hex")
    .slice(0, TWEAKS_TOKEN_LENGTH);
}

/**
 * O token do ambiente visual: lê o arquivo do segredo. O shell tira só as quebras de linha do fim
 * (`$(cat …)` no env.sh); aqui é a mesma regra, para os dois lados darem o mesmo token.
 * @param {string} [secretFile] o arquivo (só os testes passam)
 * @returns {string}
 */
export function readTweaksToken(secretFile) {
  let text;
  try {
    text = readFileSync(
      secretFile ?? join(visualDbDir(), VISUAL_DB_FILES.secret),
      "utf8",
    );
  } catch {
    throw new Error(MISSING_SECRET);
  }
  return tweaksToken(text.replace(/\n+$/, ""));
}
