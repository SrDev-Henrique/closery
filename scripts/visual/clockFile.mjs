// O arquivo do relógio visual (`<sdd>/visual-db/clock.json`): o instante visual e a âncora (ms reais em
// que o app visual subiu). `bun run visual:app` o grava; o seed e as páginas das ferramentas o leem.
//   node scripts/visual/clockFile.mjs write   grava o arquivo (VISUAL_NOW do ambiente) e imprime a âncora
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import {
  readJsonInsideSdd,
  VISUAL_DB_FILES,
  visualDbDir,
  writeInsideSdd,
} from "./paths.mjs";

const { clockOffset, browserShim } = createRequire(import.meta.url)(
  "./clock.cjs",
);

export const MISSING_CLOCK =
  "relógio visual ausente: suba o app visual com bun run visual:app";

/** @returns {string} */
export function clockFilePath() {
  return join(visualDbDir(), VISUAL_DB_FILES.clock);
}

/**
 * @param {string} visualNow ISO
 * @param {number} anchorMs
 * @returns {{ visualNow: string, anchorMs: number }}
 */
export function writeClock(visualNow, anchorMs) {
  clockOffset(visualNow, anchorMs); // valida os dois
  const clock = { visualNow, anchorMs };
  writeInsideSdd(clockFilePath(), `${JSON.stringify(clock, null, 1)}\n`);
  return clock;
}

/**
 * Lê e valida o `clock.json`.
 * @returns {{ visualNow: string, anchorMs: number, offsetMs: number }}
 */
export function readClock() {
  let raw;
  try {
    raw = /** @type {{ visualNow?: unknown, anchorMs?: unknown }} */ (
      readJsonInsideSdd(clockFilePath())
    );
  } catch {
    throw new Error(MISSING_CLOCK);
  }
  if (typeof raw.visualNow !== "string" || typeof raw.anchorMs !== "number") {
    throw new Error(`clock.json inválido: ${MISSING_CLOCK}`);
  }
  return {
    visualNow: raw.visualNow,
    anchorMs: raw.anchorMs,
    offsetMs: clockOffset(raw.visualNow, raw.anchorMs),
  };
}

/**
 * O instante visual de agora (instante visual + tempo real desde a âncora).
 * @param {number} [realNowMs]
 * @returns {Date}
 */
export function visualNowDate(realNowMs = Date.now()) {
  return new Date(realNowMs + readClock().offsetMs);
}

/**
 * O script para `context.addInitScript` que põe o Date da página no mesmo relógio do app.
 * @returns {string}
 */
export function clockInitScript() {
  return browserShim(readClock().offsetMs);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href &&
  process.argv[2] === "write"
) {
  const visualNow = process.env.VISUAL_NOW;
  if (!visualNow) {
    console.error(
      "clockFile: VISUAL_NOW ausente (rode . scripts/visual/env.sh)",
    );
    process.exit(1);
  }
  const anchorMs = Date.now();
  writeClock(visualNow, anchorMs);
  process.stdout.write(String(anchorMs));
}
