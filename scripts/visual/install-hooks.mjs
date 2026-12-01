// Instala os dois hooks que rodam o check-names (spec §7):
//   pre-commit  confere o que entra no commit (--staged)
//   commit-msg  confere a mensagem do commit (--file="$1")
//   node scripts/visual/install-hooks.mjs           instala ou regrava os nossos
//   node scripts/visual/install-hooks.mjs --remove  apaga só os nossos
// Grava só os arquivos de `git rev-parse --git-path hooks/<nome>` (respeita o
// core.hooksPath; fora da árvore de trabalho): é a exceção declarada à regra do
// .git/sdd. Um hook que não é deste projeto nunca é tocado (código 1): se um dos
// dois for alheio, o outro também não é gravado.
// Numa branch sem scripts/visual/check-names.mjs (uma branch antiga, ou a main
// antes do merge do PR B) o hook deixa o commit passar com um aviso.
import { execFileSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { parseCliArgs } from "./config.mjs";

export const HOOK_MARKER = "# closery:check-names";

/** O script que os hooks rodam, relativo à raiz da árvore (o cwd de um hook do git). */
export const CHECK_NAMES_SCRIPT = "scripts/visual/check-names.mjs";

/** O aviso do hook numa branch que não tem o {@link CHECK_NAMES_SCRIPT}. */
export const MISSING_SCRIPT_WARNING = `aviso (closery:check-names): esta branch não tem ${CHECK_NAMES_SCRIPT}; o commit segue sem a conferência da lista de nomes.`;

/** O aviso do commit-msg: o mesmo, com o nome do hook (para saber qual dos dois avisou). */
export const COMMIT_MSG_MISSING_SCRIPT_WARNING = MISSING_SCRIPT_WARNING.replace(
  "(closery:check-names)",
  "(closery:check-names, commit-msg)",
);

const USAGE = "Uso: node scripts/visual/install-hooks.mjs [--remove]";

/**
 * O que o git chama `hooks/<nome>`, com o comando que o hook roda no check-names.
 * @typedef {{ name: string, command: string, script: () => string }} Hook
 */

/**
 * O hook, com LF (o sh do Git para Windows não aceita CRLF). Sem o check-names na
 * branch, avisa e sai com 0; com ele, o código é o do check-names.
 * @param {string} args o que vem depois do script na linha do `exec`
 * @returns {string}
 */
function guardedScript(args) {
  return guardedLines(MISSING_SCRIPT_WARNING, [
    `exec node ${CHECK_NAMES_SCRIPT} ${args}`,
  ]);
}

/**
 * O esqueleto dos dois hooks: a marca, o desvio da branch sem o check-names e o corpo.
 * @param {string} warning
 * @param {string[]} body o que roda quando o check-names existe
 * @returns {string}
 */
function guardedLines(warning, body) {
  return [
    "#!/bin/sh",
    `${HOOK_MARKER} (instalado por scripts/visual/install-hooks.mjs)`,
    `if [ ! -f ${CHECK_NAMES_SCRIPT} ]; then`,
    `  echo "${warning}" >&2`,
    "  exit 0",
    "fi",
    ...body,
    "",
  ].join("\n");
}

/**
 * O pre-commit: confere o que está no índice.
 * @returns {string}
 */
export function hookScript() {
  return guardedScript("--staged");
}

/** A linha de tesoura que o git põe antes do diff do `commit -v`. */
export const SCISSORS_SED = "/^# -* >8 -*$/,$d";

/**
 * O commit-msg: confere só a mensagem de verdade. O arquivo que o git passa como primeiro argumento
 * traz comentários (`# On branch …`, a lista de arquivos) e, no `commit -v`, o diff depois da linha
 * de tesoura; os dois saem antes de rodar o check-names, num arquivo temporário.
 * @returns {string}
 */
export function commitMsgHookScript() {
  return guardedLines(COMMIT_MSG_MISSING_SCRIPT_WARNING, [
    'MSG_FILE="$(mktemp)"',
    "trap 'rm -f \"$MSG_FILE\"' EXIT",
    `sed -e '${SCISSORS_SED}' -e '/^#/d' "$1" > "$MSG_FILE"`,
    `node ${CHECK_NAMES_SCRIPT} --file="$MSG_FILE"`,
  ]);
}

/** @type {Hook[]} */
const HOOKS = [
  {
    name: "pre-commit",
    command: `node ${CHECK_NAMES_SCRIPT} --staged`,
    script: hookScript,
  },
  {
    name: "commit-msg",
    command: `node ${CHECK_NAMES_SCRIPT} --file="$1"`,
    script: commitMsgHookScript,
  },
];

/**
 * É o nosso quando uma linha começa pela marca (seguida de espaço ou do fim).
 * @param {string} content
 * @returns {boolean}
 */
export function isOurHook(content) {
  return content
    .split(/\r?\n/)
    .some((line) => line === HOOK_MARKER || line.startsWith(`${HOOK_MARKER} `));
}

/**
 * @param {string} name
 * @returns {string}
 */
function hookPath(name) {
  return execFileSync(
    "git",
    ["rev-parse", "--path-format=absolute", "--git-path", `hooks/${name}`],
    { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  ).trim();
}

/**
 * @param {string[]} argv
 * @returns {0 | 1 | 2}
 */
function main(argv) {
  const { flags, positional } = parseCliArgs(argv);
  const unknown = Object.keys(flags).filter((name) => name !== "remove");
  if (
    positional.length > 0 ||
    unknown.length > 0 ||
    (flags.remove !== undefined && flags.remove !== true)
  ) {
    console.error(USAGE);
    return 2;
  }
  const slots = HOOKS.map((hook) => {
    const file = hookPath(hook.name);
    const current = existsSync(file) ? readFileSync(file, "utf8") : null;
    return {
      hook,
      file,
      current,
      foreign: current !== null && !isOurHook(current),
    };
  });
  if (flags.remove === true) {
    let status = /** @type {0 | 1} */ (0);
    for (const { hook, file, current, foreign } of slots) {
      if (current === null) {
        console.log(`nenhum ${hook.name} em ${file}: nada a remover.`);
      } else if (foreign) {
        console.error(
          `o ${hook.name} em ${file} não é deste projeto: nada foi removido.`,
        );
        status = 1;
      } else {
        rmSync(file);
        console.log(`hook removido: ${file}`);
      }
    }
    return status;
  }
  const foreign = slots.filter((slot) => slot.foreign);
  if (foreign.length > 0) {
    for (const { hook, file } of foreign) {
      console.error(
        `já existe um ${hook.name} que não é deste projeto em ${file}; nada foi gravado. Junte à mão: acrescente a linha "[ ! -f ${CHECK_NAMES_SCRIPT} ] || ${hook.command} || exit 1" ao hook que existe.`,
      );
    }
    return 1;
  }
  for (const { hook, file, current } of slots) {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, hook.script());
    chmodSync(file, 0o755);
    console.log(
      `${current === null ? "hook instalado" : "hook regravado"}: ${file}`,
    );
  }
  return 0;
}

/** Só roda como script (`node scripts/visual/install-hooks.mjs`); importado pelo teste, não faz nada. */
function runsAsScript() {
  const entry = process.argv[1];
  if (!entry) return false;
  const a = resolve(entry);
  const b = fileURLToPath(import.meta.url);
  return process.platform === "win32"
    ? a.toLowerCase() === b.toLowerCase()
    : a === b;
}

if (runsAsScript()) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    console.error(
      `install-hooks: ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exitCode = 1;
  }
}
