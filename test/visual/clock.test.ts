import { readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// Relógio do app visual (scripts/visual/clock.cjs): puro, sem navegador nem servidor.
const require = createRequire(import.meta.url);
const { clockOffset, shiftedDate, browserShim } =
  require("../../scripts/visual/clock.cjs") as {
    clockOffset: (iso: string, anchorMs: number) => number;
    shiftedDate: (real: DateConstructor, offsetMs: number) => DateConstructor;
    browserShim: (offsetMs: number) => string;
  };

const OFFSET = 10 * 24 * 3600 * 1000;

describe("clockOffset", () => {
  it("é o instante visual menos a âncora", () => {
    expect(clockOffset("2026-11-27T21:00:00.000Z", 1000)).toBe(
      Date.parse("2026-11-27T21:00:00.000Z") - 1000,
    );
  });

  it("recusa um ISO inválido", () => {
    expect(() => clockOffset("ontem", 0)).toThrow("VISUAL_NOW");
    expect(() => clockOffset("", 0)).toThrow("VISUAL_NOW");
  });

  it("recusa uma âncora que não é número", () => {
    expect(() => clockOffset("2026-11-27T21:00:00.000Z", Number.NaN)).toThrow(
      "VISUAL_CLOCK_ANCHOR",
    );
    expect(() =>
      clockOffset("2026-11-27T21:00:00.000Z", Number.POSITIVE_INFINITY),
    ).toThrow("VISUAL_CLOCK_ANCHOR");
  });
});

describe("shiftedDate", () => {
  const D = shiftedDate(Date, OFFSET);

  it("new D() e D.now() andam o deslocamento à frente", () => {
    const before = Date.now() + OFFSET;
    const a = new D().getTime();
    const b = D.now();
    const after = Date.now() + OFFSET;
    expect(a).toBeGreaterThanOrEqual(before);
    expect(a).toBeLessThanOrEqual(after);
    expect(b).toBeGreaterThanOrEqual(before);
    expect(b).toBeLessThanOrEqual(after);
  });

  it("com argumentos é o Date real", () => {
    expect(new D(0).getTime()).toBe(0);
    expect(new D("2020-01-01").getTime()).toBe(Date.parse("2020-01-01"));
    expect(new D(2020, 0, 2).getTime()).toBe(new Date(2020, 0, 2).getTime());
    expect(D.parse("2020-01-01")).toBe(Date.parse("2020-01-01"));
    expect(D.UTC(2020, 0, 1)).toBe(Date.UTC(2020, 0, 1));
  });

  it("D() sem new devolve texto", () => {
    expect(typeof (D as unknown as () => string)()).toBe("string");
  });

  it("instanceof Date vale nos dois sentidos", () => {
    expect(new D() instanceof Date).toBe(true);
    expect(new Date() instanceof D).toBe(true);
  });

  it("subclasse mantém o protótipo", () => {
    class X extends D {}
    const x = new X();
    expect(x instanceof X).toBe(true);
    expect(x instanceof Date).toBe(true);
    expect(Object.getPrototypeOf(x)).toBe(X.prototype);
    expect(x.getTime()).toBeGreaterThan(Date.now() + OFFSET - 5000);
  });

  it("o tempo corre: dois now() com intervalo real diferem", async () => {
    const a = D.now();
    await new Promise((r) => setTimeout(r, 30));
    expect(D.now() - a).toBeGreaterThanOrEqual(25);
  });

  it("deslocamento zero é o relógio real", () => {
    const Z = shiftedDate(Date, 0);
    expect(Math.abs(Z.now() - Date.now())).toBeLessThan(50);
  });
});

describe("browserShim", () => {
  it("é um script autocontido que desloca o Date de uma página", () => {
    const script = browserShim(OFFSET);
    const fakeGlobal = { Date } as { Date: DateConstructor };
    new Function("globalThis", `${script}`)(fakeGlobal);
    expect(fakeGlobal.Date).not.toBe(Date);
    expect(fakeGlobal.Date.now()).toBeGreaterThan(Date.now() + OFFSET - 5000);
    expect(new fakeGlobal.Date(0).getTime()).toBe(0);
  });

  it("recusa um deslocamento que não é número", () => {
    expect(() => browserShim(Number.NaN)).toThrow("deslocamento");
  });
});

describe("src/ não conhece o relógio visual", () => {
  function files(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) return files(full);
      return /\.(tsx?|jsx?|mjs|cjs)$/.test(name) ? [full] : [];
    });
  }

  it("nenhum arquivo de src/ contém VISUAL_NOW", () => {
    const src = join(import.meta.dirname, "..", "..", "src");
    const hits = files(src)
      .filter((f) => readFileSync(f, "utf8").includes("VISUAL_NOW"))
      .map((f) => relative(src, f));
    expect(hits).toEqual([]);
  });
});

describe("app.sh", () => {
  const text = readFileSync(
    join(import.meta.dirname, "..", "..", "scripts", "visual", "app.sh"),
    "utf8",
  );

  it("carrega o env.sh e o relógio por --require, só para a 3202 e localhost", () => {
    expect(text).toContain(". scripts/visual/env.sh");
    expect(text).toContain("clockFile.mjs write");
    expect(text).toContain("VISUAL_CLOCK_ANCHOR");
    expect(text).toContain("--require");
    expect(text).toContain("-H localhost -p 3202");
    for (const port of ["3000", "3200", "3201"]) {
      expect(text).not.toContain(`-p ${port}`);
    }
  });

  it("confere o argumento e a porta 3202 antes de gravar o clock.json", () => {
    const write = text.indexOf("clockFile.mjs write");
    expect(text.indexOf('MODE="${1:-start}"')).toBeGreaterThan(-1);
    expect(text.indexOf('MODE="${1:-start}"')).toBeLessThan(write);
    expect(text.indexOf("portBusy.mjs 3202")).toBeGreaterThan(-1);
    expect(text.indexOf("portBusy.mjs 3202")).toBeLessThan(write);
    expect(text.indexOf("uso: bun run visual:app")).toBeLessThan(write);
  });
});
