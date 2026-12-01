import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  isClockStale,
  MISSING_CLOCK,
  STALE_CLOCK,
} from "../../scripts/visual/clockFile.mjs";
import { createTempRepo, type TempRepo } from "./tempRepo";

// O arquivo do relógio visual (clockFile.mjs) e a carga de clock.cjs por --require, cada um num
// processo filho: o caminho do sdd sai do git do cwd, então o filho roda no repositório temporário.

const VISUAL_NOW = "2026-11-27T21:00:00.000Z"; // 18h de São Paulo
const HOUR = 3600 * 1000;
const CLOCK_URL = pathToFileURL(
  resolve("scripts", "visual", "clockFile.mjs"),
).href;
const CLOCK_CJS = resolve("scripts", "visual", "clock.cjs");
const PROTO_URL = pathToFileURL(resolve("scripts", "visual", "proto.mjs")).href;

describe("isClockStale (puro)", () => {
  const visualNow = VISUAL_NOW;
  const anchorMs = Date.parse("2026-12-01T12:00:00.000Z");
  const offsetMs = Date.parse(visualNow) - anchorMs;

  it("recente: o mesmo dia visual horas depois da subida", () => {
    expect(isClockStale({ visualNow, offsetMs }, anchorMs)).toBe(false);
    expect(isClockStale({ visualNow, offsetMs }, anchorMs + 2 * HOUR)).toBe(
      false,
    );
  });

  it("velha: o dia de São Paulo virou", () => {
    expect(isClockStale({ visualNow, offsetMs }, anchorMs + 7 * HOUR)).toBe(
      true,
    );
    const old = Date.parse("2026-11-01T12:00:00.000Z");
    expect(
      isClockStale(
        { visualNow, offsetMs: Date.parse(visualNow) - old },
        anchorMs,
      ),
    ).toBe(true);
  });
});

describe("clockFile.mjs e clock.cjs em processo filho", () => {
  let repo: TempRepo;
  const env = () =>
    Object.fromEntries(
      Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")),
    ) as NodeJS.ProcessEnv;

  beforeEach(() => {
    repo = createTempRepo();
  });
  afterEach(() => repo.remove());

  const writeRaw = (content: string) => {
    const dir = join(repo.dir, ".git", "sdd", "visual-db");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "clock.json"), content);
  };
  /** roda o código ESM no repositório temporário */
  function runModule(code: string) {
    return spawnSync(process.execPath, ["--input-type=module", "-e", code], {
      cwd: repo.dir,
      env: env(),
      encoding: "utf8",
    });
  }
  const evalClock = (body: string) =>
    runModule(
      `import * as c from ${JSON.stringify(CLOCK_URL)};\ntry { console.log(JSON.stringify({ ok: await (async () => { ${body} })() })); } catch (e) { console.log(JSON.stringify({ error: e.message })); }`,
    );
  const out = (r: { stdout: string }) => JSON.parse(r.stdout.trim());

  it("readClock com arquivo ausente: o aviso de subir o app visual", () => {
    expect(out(evalClock("return c.readClock()")).error).toBe(MISSING_CLOCK);
  });

  it("readClock com JSON inválido: erro claro, diferente de ausente", () => {
    writeRaw("{ não é json");
    const { error } = out(evalClock("return c.readClock()"));
    expect(error).toContain("ilegível");
    expect(error).not.toBe(MISSING_CLOCK);
  });

  it("readClock com anchorMs que não é número, ou conteúdo nulo: inválido", () => {
    writeRaw(JSON.stringify({ visualNow: VISUAL_NOW, anchorMs: "ontem" }));
    expect(out(evalClock("return c.readClock()")).error).toContain(
      "clock.json inválido",
    );
    writeRaw("null");
    expect(out(evalClock("return c.readClock()")).error).toContain(
      "clock.json inválido",
    );
  });

  it("writeClock grava o arquivo e readClock o devolve com o deslocamento", () => {
    const anchor = Date.parse("2026-11-27T20:00:00.000Z");
    const { ok } = out(
      evalClock(
        `c.writeClock(${JSON.stringify(VISUAL_NOW)}, ${anchor}); return c.readClock(${anchor});`,
      ),
    );
    expect(ok).toEqual({
      visualNow: VISUAL_NOW,
      anchorMs: anchor,
      offsetMs: Date.parse(VISUAL_NOW) - anchor,
    });
  });

  it("writeClock recusa uma âncora que não é número e não grava", () => {
    const { error } = out(
      evalClock(`c.writeClock(${JSON.stringify(VISUAL_NOW)}, NaN)`),
    );
    expect(error).toContain("VISUAL_CLOCK_ANCHOR");
    expect(out(evalClock("return c.readClock()")).error).toBe(MISSING_CLOCK);
  });

  it("readClock, visualNowDate e clockInitScript recusam a âncora velha", () => {
    const anchor = Date.now();
    // visualNow no dia de São Paulo de agora; a âncora é de 30 h atrás: o dia visual virou.
    const visualNow = new Date(anchor).toISOString();
    writeRaw(
      JSON.stringify({ visualNow, anchorMs: anchor - 30 * HOUR }),
    );
    expect(out(evalClock("return c.readClock()")).error).toBe(STALE_CLOCK);
    expect(out(evalClock("return c.visualNowDate()")).error).toBe(STALE_CLOCK);
    expect(out(evalClock("return c.clockInitScript()")).error).toBe(
      STALE_CLOCK,
    );
    expect(STALE_CLOCK).toContain("bun run visual:app");
  });

  it("defaultNow: sem arquivo, hora real com aviso; âncora recente, relógio visual; velha, recusa", () => {
    const real = Date.parse("2026-12-01T15:00:00.000Z");
    const none = out(
      evalClock(
        `const w = []; const d = c.defaultNow(${real}, (m) => w.push(m)); return { t: d.getTime(), w };`,
      ),
    ).ok;
    expect(none.t).toBe(real);
    expect(none.w).toHaveLength(1);
    expect(none.w[0]).toContain("hora real");

    const anchor = Date.parse("2026-12-01T12:00:00.000Z");
    writeRaw(JSON.stringify({ visualNow: VISUAL_NOW, anchorMs: anchor }));
    const fresh = out(
      evalClock(`return c.defaultNow(${anchor + HOUR}, () => {}).getTime()`),
    ).ok;
    expect(fresh).toBe(Date.parse(VISUAL_NOW) + HOUR);
    expect(
      out(evalClock(`return c.defaultNow(${anchor + 9 * HOUR}, () => {})`))
        .error,
    ).toBe(STALE_CLOCK);
  });

  it("protoContextNow (as trocas do protótipo) usa o relógio visual, não a hora real", () => {
    const anchor = Date.parse("2026-12-01T12:00:00.000Z");
    writeRaw(JSON.stringify({ visualNow: VISUAL_NOW, anchorMs: anchor }));
    const result = runModule(
      `import { protoContextNow } from ${JSON.stringify(PROTO_URL)};\nconsole.log(protoContextNow(${anchor + HOUR}).toISOString());`,
    );
    expect(result.stdout.trim()).toBe(
      new Date(Date.parse(VISUAL_NOW) + HOUR).toISOString(),
    );
  });

  describe("clock.cjs por --require e o gate VISUAL_CLOCK_INSTALL", () => {
    const target = "2030-01-01T12:00:00.000Z";
    function run(extraEnv: Record<string, string>, code: string) {
      return spawnSync(process.execPath, ["--require", CLOCK_CJS, "-e", code], {
        cwd: repo.dir,
        env: { ...env(), ...extraEnv },
        encoding: "utf8",
      });
    }
    const deltaCode =
      "console.log(Date.now() - Date.parse(process.env.VISUAL_NOW))";

    it("com o gate, Date.now() fica perto do instante visual", () => {
      const result = run(
        {
          VISUAL_NOW: target,
          VISUAL_CLOCK_ANCHOR: String(Date.now()),
          VISUAL_CLOCK_INSTALL: "1",
        },
        deltaCode,
      );
      expect(Math.abs(Number(result.stdout.trim()))).toBeLessThan(30_000);
    });

    it("sem o gate, o Date é o real mesmo com VISUAL_NOW e a âncora no ambiente", () => {
      const result = run(
        { VISUAL_NOW: target, VISUAL_CLOCK_ANCHOR: String(Date.now()) },
        deltaCode,
      );
      expect(Number(result.stdout.trim())).toBeLessThan(-365 * 24 * HOUR);
    });

    it("com o gate e o VISUAL_NOW inválido, o processo falha", () => {
      const result = run(
        {
          VISUAL_NOW: "ontem",
          VISUAL_CLOCK_ANCHOR: "1",
          VISUAL_CLOCK_INSTALL: "1",
        },
        "1",
      );
      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain("VISUAL_NOW");
    });
  });
});
