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

export const STALE_CLOCK =
  "o dia visual virou: suba o app visual de novo (bun run visual:app)";

const SAO_PAULO_DAY = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * O dia (AAAA-MM-DD) de São Paulo de um instante.
 * @param {number} ms
 * @returns {string}
 */
function saoPauloDay(ms) {
  return SAO_PAULO_DAY.format(new Date(ms));
}

/**
 * A âncora velha: o dia de São Paulo de (agora real + deslocamento) já não é o do instante visual, e
 * as datas do mundo visual (relativas ao dia visual) deixariam de bater com o app. Pura.
 * @param {{ visualNow: string, offsetMs: number }} clock
 * @param {number} [realNowMs]
 * @returns {boolean}
 */
export function isClockStale(clock, realNowMs = Date.now()) {
  return (
    saoPauloDay(realNowMs + clock.offsetMs) !==
    saoPauloDay(Date.parse(clock.visualNow))
  );
}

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
 * Lê e valida o `clock.json`. Arquivo ausente, JSON ilegível, campos errados e dia visual que virou
 * são erros diferentes, cada um com a sua mensagem.
 * @param {number} [realNowMs]
 * @returns {{ visualNow: string, anchorMs: number, offsetMs: number }}
 */
export function readClock(realNowMs = Date.now()) {
  let raw;
  try {
    raw = /** @type {{ visualNow?: unknown, anchorMs?: unknown } | null} */ (
      readJsonInsideSdd(clockFilePath())
    );
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`clock.json ilegível (JSON inválido): ${MISSING_CLOCK}`);
    }
    throw new Error(MISSING_CLOCK);
  }
  if (
    raw === null ||
    typeof raw !== "object" ||
    typeof raw.visualNow !== "string" ||
    typeof raw.anchorMs !== "number"
  ) {
    throw new Error(`clock.json inválido: ${MISSING_CLOCK}`);
  }
  const clock = {
    visualNow: raw.visualNow,
    anchorMs: raw.anchorMs,
    offsetMs: clockOffset(raw.visualNow, raw.anchorMs),
  };
  if (isClockStale(clock, realNowMs)) throw new Error(STALE_CLOCK);
  return clock;
}

/**
 * O instante visual de agora (instante visual + tempo real desde a âncora).
 * @param {number} [realNowMs]
 * @returns {Date}
 */
export function visualNowDate(realNowMs = Date.now()) {
  return new Date(realNowMs + readClock(realNowMs).offsetMs);
}

/**
 * O instante do seed sem --now: o do relógio visual. Sem o arquivo do relógio, a hora real, com aviso
 * (o app e o seed discordariam da data); com o dia visual virado, recusa.
 * @param {number} [realNowMs]
 * @param {(message: string) => void} [warn]
 * @returns {Date}
 */
export function defaultNow(realNowMs = Date.now(), warn = console.error) {
  try {
    return new Date(realNowMs + readClock(realNowMs).offsetMs);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message === STALE_CLOCK) throw error;
    warn(`aviso: ${message}; o seed usa a hora real`);
    return new Date(realNowMs);
  }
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
