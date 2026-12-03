import { execFileSync, spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { VISUAL_TWEAKS_URL } from "../../scripts/visual/config.mjs";
import {
  MISSING_SECRET,
  readTweaksToken,
  tweaksToken,
} from "../../scripts/visual/tweaksToken.mjs";

// O token dos Tweaks: o app (que o recebe do env.sh) e o processo local (que o calcula de tweaksToken.mjs) precisam
// chegar ao mesmo valor do mesmo segredo, e o segredo nunca aparece.

const ENV_SH = resolve("scripts/visual/env.sh");
const hasSh = spawnSync("sh", ["-c", "exit 0"]).status === 0;
const SECRET = "segredo-de-teste-dos-tweaks";
// sha256("closery-tweaks:segredo-de-teste-dos-tweaks"), os 32 primeiros: fixa a fórmula do contrato.
const SECRET_TOKEN = "03d9c75fb966e8b14c5830ce7913e81e";

describe("tweaksToken", () => {
  it("é o sha256 de 'closery-tweaks:' mais o segredo, 32 hexadecimais", () => {
    expect(tweaksToken(SECRET)).toBe(SECRET_TOKEN);
    expect(tweaksToken(SECRET)).toMatch(/^[0-9a-f]{32}$/);
  });

  it("segredos diferentes dão tokens diferentes, e o mesmo segredo, o mesmo token", () => {
    expect(tweaksToken("a")).not.toBe(tweaksToken("b"));
    expect(tweaksToken("a")).toBe(tweaksToken("a"));
  });

  it("um segredo vazio não vira token", () => {
    expect(() => tweaksToken("")).toThrow(MISSING_SECRET);
  });
});

describe("readTweaksToken", () => {
  const root = realpathSync.native(
    mkdtempSync(join(tmpdir(), "closery-tweaks-")),
  );
  const file = join(root, "secret");

  afterAll(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it("lê o arquivo do segredo e tira só as quebras de linha do fim, como o `$(cat …)` do shell", () => {
    writeFileSync(file, SECRET);
    expect(readTweaksToken(file)).toBe(SECRET_TOKEN);
    writeFileSync(file, `${SECRET}\n\n`);
    expect(readTweaksToken(file)).toBe(SECRET_TOKEN);
    writeFileSync(file, ` ${SECRET}`);
    expect(readTweaksToken(file)).not.toBe(SECRET_TOKEN);
  });

  it("sem o arquivo, ou com ele vazio, recusa com a mensagem e sem o caminho", () => {
    expect(() => readTweaksToken(join(root, "nao-existe"))).toThrow(
      MISSING_SECRET,
    );
    writeFileSync(file, "\n");
    expect(() => readTweaksToken(file)).toThrow(MISSING_SECRET);
  });
});

describe("env.sh, o texto", () => {
  const source = readFileSync(ENV_SH, "utf8");
  const code = source
    .split("\n")
    .filter((line) => !line.trim().startsWith("#"));

  it("liga o painel só com as três variáveis, com a URL do processo local e sem NEXT_PUBLIC", () => {
    expect(code).toContain('export VISUAL_TWEAKS="1"');
    expect(code).toContain(`export VISUAL_TWEAKS_URL="${VISUAL_TWEAKS_URL}"`);
    expect(code).toContain("export VISUAL_TWEAKS_TOKEN");
    expect(source).not.toContain("NEXT_PUBLIC_VISUAL");
  });

  it("calcula o token com o node, da mesma fórmula, sem imprimir o segredo", () => {
    const line = code.find((l) => l.startsWith("VISUAL_TWEAKS_TOKEN="));
    expect(line).toContain("closery-tweaks:");
    expect(line).toContain('createHash("sha256")');
    expect(line).toContain(".slice(0, 32)");
    expect(line).not.toMatch(/\b(echo|printf)\b/);
  });
});

describe.skipIf(!hasSh)("env.sh, o token rodando no sh", () => {
  const root = realpathSync.native(
    mkdtempSync(join(tmpdir(), "closery-tweaks-env-")),
  );
  const repo = join(root, "repo");
  const secretFile = join(repo, ".git", "sdd", "visual-db", "secret");
  const script = ENV_SH.replaceAll("\\", "/");
  const run = () =>
    spawnSync(
      "sh",
      [
        "-c",
        '. "$ENV_SH" && printf "%s\\n%s\\n%s\\n" "$VISUAL_TWEAKS" "$VISUAL_TWEAKS_URL" "$VISUAL_TWEAKS_TOKEN"',
      ],
      {
        cwd: repo,
        encoding: "utf8",
        env: { ...process.env, ENV_SH: script, GIT_CEILING_DIRECTORIES: root },
      },
    );

  beforeAll(() => {
    mkdirSync(repo);
    execFileSync("git", ["init", "-q"], { cwd: repo });
    mkdirSync(join(repo, ".git", "sdd", "visual-db"), { recursive: true });
  });

  afterAll(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it("exporta o mesmo token que tweaksToken.mjs calcula do segredo (com e sem quebra de linha no fim)", () => {
    for (const content of [SECRET, `${SECRET}\n`]) {
      writeFileSync(secretFile, content);
      const result = run();
      expect(result.status).toBe(0);
      expect(result.stdout.split(/\r?\n/).slice(0, 3)).toEqual([
        "1",
        VISUAL_TWEAKS_URL,
        SECRET_TOKEN,
      ]);
      expect(`${result.stdout}${result.stderr}`).not.toContain(SECRET);
    }
  });

  it("com o segredo que o próprio env.sh gera, o token do app e o do processo local são o mesmo", () => {
    rmSync(secretFile);
    const result = run();
    expect(result.status).toBe(0);
    const token = result.stdout.split(/\r?\n/)[2];
    expect(token).toMatch(/^[0-9a-f]{32}$/);
    expect(token).toBe(readTweaksToken(secretFile));
    expect(`${result.stdout}${result.stderr}`).not.toContain(
      readFileSync(secretFile, "utf8"),
    );
  });
});
