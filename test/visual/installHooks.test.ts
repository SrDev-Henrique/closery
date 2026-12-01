import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  CHECK_NAMES_SCRIPT,
  COMMIT_MSG_MISSING_SCRIPT_WARNING,
  commitMsgHookScript,
  HOOK_MARKER,
  hookScript,
  isOurHook,
  MISSING_SCRIPT_WARNING,
} from "../../scripts/visual/install-hooks.mjs";
import { createTempRepo, SCRIPTS_DIR, type TempRepo } from "./tempRepo";

// O pre-commit do check-names (spec §7): o script, a marca e o CLI que instala,
// regrava e remove só o nosso, num repositório git temporário.

const FOREIGN_HOOK = "#!/bin/sh\nexec npx lint-staged\n";

describe("hookScript", () => {
  it("é o script da spec §7 com o desvio da branch sem o check-names, com LF e a marca na segunda linha", () => {
    expect(HOOK_MARKER).toBe("# closery:check-names");
    expect(CHECK_NAMES_SCRIPT).toBe("scripts/visual/check-names.mjs");
    expect(hookScript()).toBe(
      [
        "#!/bin/sh",
        "# closery:check-names (instalado por scripts/visual/install-hooks.mjs)",
        "if [ ! -f scripts/visual/check-names.mjs ]; then",
        `  echo "${MISSING_SCRIPT_WARNING}" >&2`,
        "  exit 0",
        "fi",
        "exec node scripts/visual/check-names.mjs --staged",
        "",
      ].join("\n"),
    );
    expect(hookScript()).not.toContain("\r");
  });

  it("é o script que a spec §7 mostra (a emenda da decisão 9 não volta ao esboço)", () => {
    const spec = readFileSync(
      join(
        process.cwd(),
        "docs/superpowers/specs/2026-11-27-processo-visual-design.md",
      ),
      "utf8",
    ).replaceAll("\r\n", "\n");
    const section = spec.slice(spec.indexOf("**`install-hooks.mjs`:**"));
    const block = section.match(/```sh\n([\s\S]*?)```/);
    expect(block?.[1]).toBe(hookScript());
  });

  it("o aviso nomeia o script e não tem nada que o sh expanda dentro das aspas", () => {
    expect(MISSING_SCRIPT_WARNING).toContain("aviso");
    expect(MISSING_SCRIPT_WARNING).toContain(CHECK_NAMES_SCRIPT);
    expect(MISSING_SCRIPT_WARNING).not.toMatch(/["$`\\\n]/);
  });
});

describe("commitMsgHookScript", () => {
  it("tem a mesma marca e o mesmo desvio do pre-commit e confere a mensagem sem comentários nem tesoura", () => {
    expect(commitMsgHookScript()).toBe(
      [
        "#!/bin/sh",
        "# closery:check-names (instalado por scripts/visual/install-hooks.mjs)",
        "if [ ! -f scripts/visual/check-names.mjs ]; then",
        `  echo "${COMMIT_MSG_MISSING_SCRIPT_WARNING}" >&2`,
        "  exit 0",
        "fi",
        'MSG_FILE="$(mktemp)"',
        "trap 'rm -f \"$MSG_FILE\"' EXIT",
        `sed -e '/^# -* >8 -*$/,$d' -e '/^#/d' "$1" > "$MSG_FILE"`,
        'node scripts/visual/check-names.mjs --file="$MSG_FILE"',
        "",
      ].join("\n"),
    );
    expect(commitMsgHookScript()).not.toContain("\r");
    expect(isOurHook(commitMsgHookScript())).toBe(true);
  });

  it("o aviso do commit-msg nomeia o hook e difere do aviso do pre-commit", () => {
    expect(COMMIT_MSG_MISSING_SCRIPT_WARNING).toContain("commit-msg");
    expect(COMMIT_MSG_MISSING_SCRIPT_WARNING).not.toBe(MISSING_SCRIPT_WARNING);
    expect(COMMIT_MSG_MISSING_SCRIPT_WARNING).not.toMatch(/["$`\\\n]/);
  });
});

describe("isOurHook", () => {
  it("reconhece o nosso, também com CRLF", () => {
    expect(isOurHook(hookScript())).toBe(true);
    expect(isOurHook(hookScript().replaceAll("\n", "\r\n"))).toBe(true);
    expect(isOurHook(`#!/bin/sh\n${HOOK_MARKER}\n`)).toBe(true);
  });

  it("recusa hook alheio, vazio, marca no meio da linha ou com outro sufixo", () => {
    expect(isOurHook("")).toBe(false);
    expect(isOurHook(FOREIGN_HOOK)).toBe(false);
    expect(isOurHook(`echo '${HOOK_MARKER}'\n`)).toBe(false);
    expect(isOurHook(`${HOOK_MARKER}-outro\n`)).toBe(false);
  });
});

describe("install-hooks.mjs (CLI)", () => {
  let repo: TempRepo;
  const defaultHook = () => join(repo.dir, ".git", "hooks", "pre-commit");

  beforeEach(() => {
    repo = createTempRepo();
  });

  afterEach(() => repo.remove());

  it("instala em .git/hooks/pre-commit e regrava sem erro (idempotente)", () => {
    const first = repo.run("install-hooks.mjs");
    expect(first.status).toBe(0);
    expect(first.stdout).toContain("hook instalado");
    expect(readFileSync(defaultHook(), "utf8")).toBe(hookScript());
    const second = repo.run("install-hooks.mjs");
    expect(second.status).toBe(0);
    expect(second.stdout).toContain("hook regravado");
    expect(readFileSync(defaultHook(), "utf8")).toBe(hookScript());
  });

  it("respeita o core.hooksPath", () => {
    repo.git("config", "core.hooksPath", ".githooks");
    expect(repo.run("install-hooks.mjs").status).toBe(0);
    expect(
      readFileSync(join(repo.dir, ".githooks", "pre-commit"), "utf8"),
    ).toBe(hookScript());
    expect(existsSync(defaultHook())).toBe(false);
  });

  it("recusa um pre-commit alheio com código 1 e não o toca", () => {
    repo.write(join(".git", "hooks", "pre-commit"), FOREIGN_HOOK);
    const result = repo.run("install-hooks.mjs");
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("não é deste projeto");
    expect(readFileSync(defaultHook(), "utf8")).toBe(FOREIGN_HOOK);
  });

  it("--remove apaga o nosso; sem hook não faz nada e sai com 0", () => {
    repo.run("install-hooks.mjs");
    const removed = repo.run("install-hooks.mjs", ["--remove"]);
    expect(removed.status).toBe(0);
    expect(existsSync(defaultHook())).toBe(false);
    const again = repo.run("install-hooks.mjs", ["--remove"]);
    expect(again.status).toBe(0);
    expect(again.stdout).toContain("nada a remover");
  });

  it("--remove recusa o hook alheio (código 1) e o deixa como está", () => {
    repo.write(join(".git", "hooks", "pre-commit"), FOREIGN_HOOK);
    expect(repo.run("install-hooks.mjs", ["--remove"]).status).toBe(1);
    expect(readFileSync(defaultHook(), "utf8")).toBe(FOREIGN_HOOK);
  });

  it("o hook instalado deixa o commit passar com o aviso numa branch sem o check-names", () => {
    expect(repo.run("install-hooks.mjs").status).toBe(0);
    repo.write("leia.txt", "texto\n");
    repo.git("add", "leia.txt");
    const commit = repo.gitResult("commit", "-q", "-m", "primeiro");
    expect(commit.status).toBe(0);
    expect(commit.stderr).toContain(MISSING_SCRIPT_WARNING);
    expect(repo.git("log", "--format=%s").trim()).toBe("primeiro");
  });

  it("com o check-names na branch, o hook roda --staged e o código dele decide o commit", () => {
    expect(repo.run("install-hooks.mjs").status).toBe(0);
    const fakeCheck = (code: number) =>
      repo.write(
        CHECK_NAMES_SCRIPT,
        `console.error("falso:" + process.argv.slice(2).join(" "));\nprocess.exit(${code});\n`,
      );
    fakeCheck(1);
    repo.write("leia.txt", "texto\n");
    repo.git("add", "leia.txt");
    const refused = repo.gitResult("commit", "-q", "-m", "recusado");
    expect(refused.status).not.toBe(0);
    expect(refused.stderr).toContain("falso:--staged");
    expect(refused.stderr).not.toContain(MISSING_SCRIPT_WARNING);
    expect(repo.gitResult("rev-parse", "--verify", "HEAD").status).not.toBe(0);
    fakeCheck(0);
    const passed = repo.gitResult("commit", "-q", "-m", "aceito");
    expect(passed.status).toBe(0);
    expect(passed.stderr).toContain("falso:--staged");
    expect(passed.stderr).not.toContain(MISSING_SCRIPT_WARNING);
    expect(repo.git("log", "--format=%s").trim()).toBe("aceito");
  });

  const commitMsgHook = () => join(repo.dir, ".git", "hooks", "commit-msg");

  it("instala também o commit-msg, uma vez só, e reinstalar não duplica", () => {
    expect(repo.run("install-hooks.mjs").status).toBe(0);
    expect(readFileSync(commitMsgHook(), "utf8")).toBe(commitMsgHookScript());
    const again = repo.run("install-hooks.mjs");
    expect(again.status).toBe(0);
    expect(again.stdout).toContain("hook regravado");
    expect(readFileSync(commitMsgHook(), "utf8")).toBe(commitMsgHookScript());
    expect(readFileSync(defaultHook(), "utf8")).toBe(hookScript());
  });

  it("respeita o core.hooksPath também no commit-msg", () => {
    repo.git("config", "core.hooksPath", ".githooks");
    expect(repo.run("install-hooks.mjs").status).toBe(0);
    expect(
      readFileSync(join(repo.dir, ".githooks", "commit-msg"), "utf8"),
    ).toBe(commitMsgHookScript());
    expect(existsSync(commitMsgHook())).toBe(false);
  });

  it("recusa um commit-msg alheio com código 1, não o toca e não grava o pre-commit", () => {
    repo.write(join(".git", "hooks", "commit-msg"), FOREIGN_HOOK);
    const result = repo.run("install-hooks.mjs");
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("não é deste projeto");
    expect(result.stderr).toContain("commit-msg");
    expect(readFileSync(commitMsgHook(), "utf8")).toBe(FOREIGN_HOOK);
    expect(existsSync(defaultHook())).toBe(false);
  });

  it("--remove apaga os dois nossos", () => {
    repo.run("install-hooks.mjs");
    const removed = repo.run("install-hooks.mjs", ["--remove"]);
    expect(removed.status).toBe(0);
    expect(existsSync(defaultHook())).toBe(false);
    expect(existsSync(commitMsgHook())).toBe(false);
  });

  it("--remove com um commit-msg alheio tira o pre-commit nosso, deixa o alheio e sai com 1", () => {
    repo.run("install-hooks.mjs");
    repo.write(join(".git", "hooks", "commit-msg"), FOREIGN_HOOK);
    const removed = repo.run("install-hooks.mjs", ["--remove"]);
    expect(removed.status).toBe(1);
    expect(removed.stderr).toContain("commit-msg");
    expect(existsSync(defaultHook())).toBe(false);
    expect(readFileSync(commitMsgHook(), "utf8")).toBe(FOREIGN_HOOK);
  });

  it("o commit-msg instalado deixa a mensagem passar com o aviso numa branch sem o check-names", () => {
    expect(repo.run("install-hooks.mjs").status).toBe(0);
    repo.write("leia.txt", "texto\n");
    repo.git("add", "leia.txt");
    const commit = repo.gitResult("commit", "-q", "-m", "primeiro");
    expect(commit.status).toBe(0);
    expect(commit.stderr).toContain(COMMIT_MSG_MISSING_SCRIPT_WARNING);
  });

  it("o aviso diz qual hook avisou: só o commit-msg avisa com o nome dele, só o pre-commit com o dele", () => {
    expect(repo.run("install-hooks.mjs").status).toBe(0);
    repo.write("leia.txt", "texto\n");
    repo.git("add", "leia.txt");
    rmSync(defaultHook());
    const onlyMsg = repo.gitResult("commit", "-q", "-m", "um");
    expect(onlyMsg.status).toBe(0);
    expect(onlyMsg.stderr).toContain(COMMIT_MSG_MISSING_SCRIPT_WARNING);
    expect(onlyMsg.stderr).not.toContain(MISSING_SCRIPT_WARNING);
    expect(repo.run("install-hooks.mjs").status).toBe(0);
    rmSync(commitMsgHook());
    repo.write("outro.txt", "texto\n");
    repo.git("add", "outro.txt");
    const onlyPre = repo.gitResult("commit", "-q", "-m", "dois");
    expect(onlyPre.status).toBe(0);
    expect(onlyPre.stderr).toContain(MISSING_SCRIPT_WARNING);
    expect(onlyPre.stderr).not.toContain(COMMIT_MSG_MISSING_SCRIPT_WARNING);
  });

  it("com o check-names na branch, o commit-msg recusa o termo da lista na mensagem e aceita a limpa", () => {
    expect(repo.run("install-hooks.mjs").status).toBe(0);
    mkdirSync(join(repo.dir, "scripts", "visual"), { recursive: true });
    for (const file of [
      "check-names.mjs",
      "config.mjs",
      "names.mjs",
      "paths.mjs",
    ]) {
      copyFileSync(
        join(SCRIPTS_DIR, file),
        join(repo.dir, "scripts", "visual", file),
      );
    }
    repo.write(
      join(".git", "sdd", "nomes-proibidos.txt"),
      "Zorvalda Quimbaia\n",
    );
    repo.write("leia.txt", "texto limpo\n");
    repo.git("add", "leia.txt");
    // O pre-commit também roda: o arquivo é limpo, então só a mensagem decide.
    const refused = repo.gitResult(
      "commit",
      "-q",
      "-m",
      "assunto\n\ncorpo com Zorvalda Quimbaia",
    );
    const output = `${refused.stdout}${refused.stderr}`;
    expect(refused.status).not.toBe(0);
    expect(output).toContain("termo nº 1");
    expect(output).not.toContain("Zorvalda");
    expect(repo.gitResult("rev-parse", "--verify", "HEAD").status).not.toBe(0);
    const passed = repo.gitResult("commit", "-q", "-m", "mensagem limpa");
    expect(passed.status).toBe(0);
    expect(repo.git("log", "--format=%s").trim()).toBe("mensagem limpa");
  });

  describe("o commit-msg só confere a mensagem de verdade", () => {
    const TERM = "Zorvalda Quimbaia";
    const SCISSORS = "# ------------------------ >8 ------------------------";
    // O commit-msg roda direto, com o arquivo que o git monta (comentários e tesoura inclusos).
    const check = (message: string) => {
      expect(repo.run("install-hooks.mjs").status).toBe(0);
      mkdirSync(join(repo.dir, "scripts", "visual"), { recursive: true });
      for (const file of [
        "check-names.mjs",
        "config.mjs",
        "names.mjs",
        "paths.mjs",
      ]) {
        copyFileSync(
          join(SCRIPTS_DIR, file),
          join(repo.dir, "scripts", "visual", file),
        );
      }
      repo.write(join(".git", "sdd", "nomes-proibidos.txt"), `${TERM}\n`);
      const file = join(repo.dir, ".git", "MSG_TESTE");
      writeFileSync(file, message);
      return spawnSync("sh", [commitMsgHook(), file], {
        cwd: repo.dir,
        encoding: "utf8",
      });
    };

    it("recusa o termo na mensagem e não o imprime", () => {
      const result = check(`assunto\n\ncorpo com ${TERM}\n`);
      expect(result.status).not.toBe(0);
      expect(`${result.stdout}${result.stderr}`).toContain("termo nº 1");
      expect(`${result.stdout}${result.stderr}`).not.toContain("Zorvalda");
    });

    it("linhas de comentário com o termo (# On branch ...) passam", () => {
      const result = check(
        `assunto\n\n# On branch ${TERM}\n# Changes to be committed:\n#\tnew file: ${TERM}.txt\n`,
      );
      expect(result.status).toBe(0);
    });

    it("a tesoura e o diff depois dela, com o termo, passam", () => {
      const diff = `${SCISSORS}\n# Do not modify or remove the line above.\ndiff --git a/x b/x\n+${TERM}\n`;
      expect(check(`assunto limpo\n\n${diff}`).status).toBe(0);
    });

    it("a tesoura não protege o termo que vem antes dela", () => {
      const result = check(`assunto ${TERM}\n\n${SCISSORS}\n+x\n`);
      expect(result.status).not.toBe(0);
    });
  });

  it.each([
    [["--forca"]],
    [["extra"]],
    [["--remove=sim"]],
  ])("argumento desconhecido %j: código 2 e nada gravado", (args) => {
    const result = repo.run("install-hooks.mjs", args);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("Uso:");
    expect(existsSync(defaultHook())).toBe(false);
  });
});
