import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

import {
  actionsMissingGuard,
  hasUseServerDirective,
  listSourceFiles,
  startsWithUseServer,
  stripComments,
} from "../../test/actionGuards";

// Guarda de toda Server Action do projeto (P27). Uma Server Action é um
// endpoint público: qualquer arquivo com "use server" tem de ser um actions.ts
// do grupo (app) (ou um dos FEATURE_ACTION_FILES), cada função exportada autoriza por conta própria
// (`requireAdmin()` sob admin/, `requireUser()` ou `requireAdmin()` no resto)
// como PRIMEIRA instrução, e nada além de funções async é exportado.

const ROOT = process.cwd();
const SRC = join(ROOT, "src");

// Pública por natureza: quem abre o convite ainda não tem sessão. A action só
// valida o token e grava o cookie do convite. Qualquer outra exceção é
// decisão de segurança e entra aqui com o motivo.
export const AUTH_ACTION_FILES: readonly string[] = [
  "src/app/(auth)/convite/[token]/actions.ts",
  // "Entrar como visitante" da demonstração: quem chama ainda não tem sessão. O guarda dela é o modo demo, a
  // primeira instrução (`describe` do arquivo real, abaixo), mais o limite de tentativas por IP.
  "src/features/demo/visitorLogin.ts",
];

// actions.ts de feature (fora do grupo (app)) que são Server Actions de propósito: a tela de perfil não
// pode morar em (app) (o primeiro acesso usa o grupo (foco), sem o shell) e a Conta a reutiliza, então a
// action fica com o domínio. Passam pelo mesmo guarda dos de (app): requireUser/requireAdmin como
// primeira instrução. Entrar aqui exige motivo. A configuração inicial (/configuracao) é do mesmo jeito: a
// tela mora fora do painel (o administrador ainda não pode entrar nele, o portão o devolveria para a própria
// configuração), então as actions dela, que aceitam a configuração por concluir, ficam com o domínio.
export const FEATURE_ACTION_FILES: readonly string[] = [
  "src/features/profile/actions.ts",
  "src/features/onboarding/actions.ts",
  // Concluir e pular o tour da demonstração: a tela do tour é `/configuracao`, fora do painel.
  "src/features/demo/actions.ts",
];

// Quantos actions.ts o guarda precisa achar (um número que só sobe: se cair, a
// varredura parou de enxergar algum arquivo). (app): actions.ts e
// passagens/actions.ts (Fase 3) e solicitacoes/actions.ts (Fase 4).
const MIN_ADMIN_ACTION_FILES = 5;
const MIN_APP_ACTION_FILES = 3;

const APP_PREFIX = "src/app/(app)/";
const ADMIN_PREFIX = "src/app/(app)/admin/";

/**
 * Problemas de um arquivo com "use server", dado o caminho (relativo à raiz,
 * com "/") e o código. [] = tudo certo. Só faz sentido para arquivos em que
 * `hasUseServerDirective` é verdadeiro.
 */
export function actionFileProblems(path: string, source: string): string[] {
  if (AUTH_ACTION_FILES.includes(path)) return [];

  const problems: string[] = [];
  const isAppActions =
    (path.startsWith(APP_PREFIX) && path.split("/").at(-1) === "actions.ts") ||
    FEATURE_ACTION_FILES.includes(path);
  if (!isAppActions) {
    problems.push(
      `"use server" só pode existir em um actions.ts sob ${APP_PREFIX} (ou em um dos FEATURE_ACTION_FILES): ${path}`,
    );
    return problems;
  }
  if (!startsWithUseServer(source)) {
    problems.push(`${path} precisa começar com "use server".`);
  }
  const allowed = path.startsWith(ADMIN_PREFIX)
    ? (["requireAdmin"] as const)
    : (["requireUser", "requireAdmin"] as const);
  for (const name of actionsMissingGuard(source, allowed)) {
    problems.push(
      `${path}: ${name} não começa com ${allowed.join("() ou ")}() (e só funções async podem ser exportadas).`,
    );
  }
  return problems;
}

function isRuntimeSource(name: string): boolean {
  return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name);
}

function relativePath(file: string): string {
  return relative(ROOT, file).replaceAll("\\", "/");
}

describe("todo arquivo com 'use server' passa pelo guarda", () => {
  const files = listSourceFiles(SRC, isRuntimeSource)
    .map((file) => ({ path: relativePath(file), file }))
    .filter(({ file }) => hasUseServerDirective(readFileSync(file, "utf8")));

  it("encontra os arquivos de actions", () => {
    const admin = files.filter(({ path }) => path.startsWith(ADMIN_PREFIX));
    const app = files.filter(
      ({ path }) =>
        path.startsWith(APP_PREFIX) && !path.startsWith(ADMIN_PREFIX),
    );
    expect(admin.length).toBeGreaterThanOrEqual(MIN_ADMIN_ACTION_FILES);
    expect(app.length).toBeGreaterThanOrEqual(MIN_APP_ACTION_FILES);
  });

  it("as exceções documentadas existem e continuam sendo 'use server'", () => {
    const paths = files.map(({ path }) => path);
    for (const exception of [...AUTH_ACTION_FILES, ...FEATURE_ACTION_FILES]) {
      expect(paths, `${exception} deixou de ser uma action`).toContain(
        exception,
      );
    }
  });

  it.each(files.map(({ path, file }) => [path, file]))("%s", (path, file) => {
    expect(
      actionFileProblems(path as string, readFileSync(file as string, "utf8")),
    ).toEqual([]);
  });
});

describe("actionFileProblems (o guarda de fato falha)", () => {
  const goodUser = `"use server";
export async function saveAction(input: unknown) {
  const actor = await requireUser();
  return run({ actor, input });
}`;

  it("action de passagem com requireUser na primeira linha → []", () => {
    expect(
      actionFileProblems("src/app/(app)/passagens/actions.ts", goodUser),
    ).toEqual([]);
  });

  it("o portão com opções (requireUser({ allowIncompleteProfile: true })) também vale como primeira instrução", () => {
    const source = `"use server";
export async function saveAction(input: unknown) {
  const actor = await requireUser({ allowIncompleteProfile: true });
  return run({ actor, input });
}`;
    expect(
      actionFileProblems("src/app/(app)/passagens/actions.ts", source),
    ).toEqual([]);
  });

  it("o portão com opções só vale como primeira instrução e com um objeto simples de opções", () => {
    const second = `"use server";
export async function saveAction(input: unknown) {
  await save(input);
  await requireUser({ allowIncompleteProfile: true });
}`;
    const nested = `"use server";
export async function saveAction(input: unknown) {
  await requireUser({ allowIncompleteProfile: { ok: true } });
}`;
    const withCall = `"use server";
export async function saveAction(input: unknown) {
  await requireUser(await other());
}`;
    for (const source of [second, nested, withCall]) {
      expect(
        actionFileProblems("src/app/(app)/passagens/actions.ts", source),
      ).toHaveLength(1);
    }
  });

  it("action fora do admin pode usar requireAdmin", () => {
    const source = `"use server";
export async function chooseSectorAction(input: unknown) {
  await requireAdmin();
}`;
    expect(actionFileProblems("src/app/(app)/actions.ts", source)).toEqual([]);
  });

  it("action sem guarda → problema com o nome dela", () => {
    const source = `"use server";
export async function saveAction(input: unknown) {
  return run({ input });
}`;
    const problems = actionFileProblems(
      "src/app/(app)/passagens/actions.ts",
      source,
    );
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("saveAction");
  });

  it("guarda só em comentário não conta", () => {
    const source = `"use server";
export async function saveAction() {
  // const actor = await requireUser();
  return 1;
}`;
    expect(
      actionFileProblems("src/app/(app)/passagens/actions.ts", source),
    ).toHaveLength(1);
  });

  it("guarda depois de outro trabalho não vale: tem de ser a primeira instrução", () => {
    const source = `"use server";
export async function saveAction(input: unknown) {
  await save(input);
  await requireUser();
}`;
    expect(
      actionFileProblems("src/app/(app)/passagens/actions.ts", source),
    ).toHaveLength(1);
  });

  it("sob admin/ só requireAdmin vale: requireUser reprova", () => {
    expect(
      actionFileProblems("src/app/(app)/admin/setores/actions.ts", goodUser),
    ).toHaveLength(1);
    const admin = goodUser.replace("requireUser", "requireAdmin");
    expect(
      actionFileProblems("src/app/(app)/admin/setores/actions.ts", admin),
    ).toEqual([]);
  });

  it("export que não é função async reprova (constante, função síncrona)", () => {
    const source = `"use server";
export const LIMIT = 3;
export function helper() { return 1; }
export async function saveAction() {
  await requireUser();
}`;
    expect(
      actionFileProblems("src/app/(app)/passagens/actions.ts", source),
    ).toHaveLength(2);
  });

  it("arquivo sem a diretiva no topo reprova", () => {
    const source = `import { x } from "y";
export async function saveAction() {
  await requireUser();
}`;
    const problems = actionFileProblems(
      "src/app/(app)/passagens/actions.ts",
      source,
    );
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('começar com "use server"');
  });

  it("'use server' inline em arquivo que não é actions.ts reprova", () => {
    const source = `export async function sneaky() {
  "use server";
  return 1;
}`;
    expect(hasUseServerDirective(source)).toBe(true);
    expect(
      actionFileProblems("src/features/handovers/sneaky.ts", source),
    ).toHaveLength(1);
    expect(
      actionFileProblems("src/app/(app)/passagens/helpers.ts", source),
    ).toHaveLength(1);
  });

  it("a action de perfil (FEATURE_ACTION_FILES) passa pelo mesmo guarda de (app)", () => {
    expect(
      actionFileProblems("src/features/profile/actions.ts", goodUser),
    ).toEqual([]);
    const semGuarda = `"use server";
export async function saveProfileAction(input: unknown) {
  return run({ input });
}`;
    expect(
      actionFileProblems("src/features/profile/actions.ts", semGuarda),
    ).toHaveLength(1);
    // Só o arquivo da lista: outro actions.ts da mesma pasta continua reprovado.
    expect(
      actionFileProblems("src/features/profile/outras.ts", goodUser),
    ).toHaveLength(1);
    expect(
      actionFileProblems("src/features/profile/actions/extra.ts", goodUser),
    ).toHaveLength(1);
  });

  it("actions.ts fora do grupo (app) reprova", () => {
    expect(
      actionFileProblems("src/features/handovers/actions.ts", goodUser),
    ).toHaveLength(1);
    expect(
      actionFileProblems("src/app/(auth)/outra/actions.ts", goodUser),
    ).toHaveLength(1);
    expect(actionFileProblems("src/app/api/actions.ts", goodUser)).toHaveLength(
      1,
    );
  });

  it("a exceção documentada do convite passa sem guarda; outro arquivo de (auth) não", () => {
    const publicAction = `"use server";
export async function armInvite(token: string) {
  return { ok: true };
}`;
    expect(
      actionFileProblems(
        "src/app/(auth)/convite/[token]/actions.ts",
        publicAction,
      ),
    ).toEqual([]);
    expect(
      actionFileProblems("src/app/(auth)/entrar/actions.ts", publicAction),
    ).toHaveLength(1);
  });
});

describe("src/app/(app)/actions.ts (o arquivo real)", () => {
  const source = readFileSync(join(SRC, "app", "(app)", "actions.ts"), "utf8");

  it("exporta chooseSectorAction e dismissInviteCardAction", () => {
    expect(source).toContain("export async function chooseSectorAction");
    expect(source).toContain("export async function dismissInviteCardAction");
  });

  it("toda função exportada começa com requireAdmin() (nenhuma é de operador)", () => {
    expect(actionsMissingGuard(source, ["requireAdmin"])).toEqual([]);
  });

  it("a dispensa do convite sem requireAdmin reprovaria", () => {
    const sneaky = source.replace(
      /(export async function dismissInviteCardAction\(\)[^{]*\{\s*)await requireAdmin\(\);/,
      "$1await requireUser();",
    );

    expect(sneaky).not.toBe(source);
    expect(actionsMissingGuard(sneaky, ["requireAdmin"])).toEqual([
      "dismissInviteCardAction",
    ]);
  });
});

describe("src/features/profile/actions.ts (o arquivo real)", () => {
  const source = readFileSync(
    join(SRC, "features", "profile", "actions.ts"),
    "utf8",
  );

  it("exporta só saveProfileAction e saveAvatarAction, e as duas começam com o portão de requireUser", () => {
    expect(source).toContain("export async function saveProfileAction");
    expect(source).toContain("export async function saveAvatarAction");
    expect(source.match(/^export\s/gm)).toHaveLength(2);
    expect(actionsMissingGuard(source, ["requireUser"])).toEqual([]);
  });

  it("só a do primeiro acesso aceita o perfil por completar: saveProfileAction abre com requireUser({ allowIncompleteProfile: true }) e saveAvatarAction (a da Conta) com o portão completo", () => {
    expect(source).toMatch(
      /saveProfileAction\([^)]*\)[^{]*\{\s*const actor = await requireUser\(\{ allowIncompleteProfile: true \}\);/,
    );
    expect(source).toMatch(
      /saveAvatarAction\([^)]*\)[^{]*\{\s*const actor = await requireUser\(\);/,
    );
    // A opção aparece uma vez só no arquivo (na do primeiro acesso): a da Conta não a repete.
    expect(stripComments(source).match(/allowIncompleteProfile/g)).toHaveLength(
      1,
    );
  });

  it("não aceita o id da pessoa da entrada: nenhum campo userId no schema nem na action", () => {
    const schemas = readFileSync(
      join(SRC, "features", "profile", "schemas.ts"),
      "utf8",
    );
    expect(stripComments(source)).not.toMatch(/\buserId\b|\bid:/);
    expect(stripComments(schemas)).not.toMatch(/\buserId\b|\bid:|idSchema/);
  });

  it("o redirect do primeiro acesso fica fora de qualquer try/catch", () => {
    const code = stripComments(source);
    expect(code).toContain('redirect("/")');
    expect(code).not.toMatch(/\btry\s*\{|\bcatch\s*\(/);
  });
});

describe("src/features/onboarding/actions.ts (o arquivo real)", () => {
  const source = readFileSync(
    join(SRC, "features", "onboarding", "actions.ts"),
    "utf8",
  );
  const code = stripComments(source);
  const exported = [
    ...code.matchAll(/^export\s+async\s+function\s+([\w$]+)/gm),
  ].map((match) => match[1]);

  it("exporta só funções async, e cada uma começa com requireAdmin aceitando a configuração e o perfil por completar", () => {
    expect(code.match(/^export\s/gm)).toHaveLength(exported.length);
    expect(exported.length).toBeGreaterThanOrEqual(17);
    expect(actionsMissingGuard(source, ["requireAdmin"])).toEqual([]);
    // Nenhuma usa requireUser: toda a configuração é do administrador, e o operador recebe o 404 do portão.
    expect(code).not.toMatch(/\brequireUser\b/);
    const gates = code.match(
      /const actor = await requireAdmin\(\{\s*allowIncompleteProfile: true,\s*allowIncompleteSetup: true,?\s*\}\);/g,
    );
    expect(gates).toHaveLength(exported.length);
  });

  it("quem age vem da sessão: o convite usa o userId do actor, e nenhum schema de entrada tem userId ou actorId", () => {
    const schemas = readFileSync(
      join(SRC, "features", "onboarding", "schemas.ts"),
      "utf8",
    );
    expect(code).toContain("actorId: current.userId");
    expect(stripComments(schemas)).not.toMatch(/\buserId\b|\bactorId\b/);
  });

  it("só completeSetupAction revalida; as outras deixam o router.refresh() do cliente (revalidate: null)", () => {
    expect(code.match(/revalidate: null/g)).toHaveLength(exported.length - 1);
    expect(code.match(/revalidate: "\/\(app\)"/g)).toHaveLength(1);
    const complete = code.slice(
      code.indexOf("export async function completeSetupAction"),
    );
    expect(complete).toContain('revalidate: "/(app)"');
  });

  it("o redirect da conclusão fica fora de qualquer try/catch e só depois de um ok", () => {
    expect(code).not.toMatch(/\btry\s*\{|\bcatch\s*\(/);
    expect(code).toMatch(/if \(!result\.ok\) return result;\s*redirect\(/);
  });

  it("a conclusão vai ao Configurar perfil quando o perfil está por completar e ao Início quando já está completo", () => {
    expect(code).toContain(
      'redirect(actor.profileCompleted === false ? PROFILE_SETUP_PATH : "/")',
    );
  });
});

describe("src/features/demo/actions.ts (o arquivo real)", () => {
  const source = readFileSync(
    join(SRC, "features", "demo", "actions.ts"),
    "utf8",
  );
  const code = stripComments(source);

  it("exporta só completeTourAction e skipTourAction, as duas começando com requireAdmin() (operador recebe o 404)", () => {
    const exported = [
      ...code.matchAll(/^export\s+async\s+function\s+([\w$]+)/gm),
    ].map((match) => match[1]);
    expect(exported).toEqual(["completeTourAction", "skipTourAction"]);
    expect(code.match(/^export\s/gm)).toHaveLength(2);
    expect(actionsMissingGuard(source, ["requireAdmin"])).toEqual([]);
    expect(code).not.toMatch(/\brequireUser\b/);
  });

  it("nenhuma das duas aceita as opções que dispensam o portão (a action do tour usa o portão completo)", () => {
    expect(code).not.toMatch(/allowIncomplete|allowPendingTour/);
  });

  it("recusa fora do modo demo ANTES de gravar o cookie", () => {
    const run = code.slice(code.indexOf("run: async"));
    expect(run.indexOf("isDemoMode()")).toBeGreaterThan(-1);
    expect(run.indexOf("isDemoMode()")).toBeLessThan(
      run.indexOf("writeTourCookie("),
    );
  });
});

describe("src/app/(app)/conta/actions.ts (o arquivo real)", () => {
  const source = readFileSync(
    join(SRC, "app", "(app)", "conta", "actions.ts"),
    "utf8",
  );
  const code = stripComments(source);

  it("exporta só revokeSessionAction e revokeOtherSessionsAction, as duas começando com o portão completo de requireUser()", () => {
    const exported = [
      ...code.matchAll(/^export\s+async\s+function\s+([\w$]+)/gm),
    ].map((match) => match[1]);
    expect(exported).toEqual([
      "revokeSessionAction",
      "revokeOtherSessionsAction",
    ]);
    expect(code.match(/^export\s/gm)).toHaveLength(2);
    expect(actionsMissingGuard(source, ["requireUser"])).toEqual([]);
    expect(code).not.toMatch(/allowIncomplete|allowPendingTour/);
  });

  it("quem age e qual é a sessão atual vêm do servidor: a entrada nunca leva o id da pessoa nem o token", () => {
    const schemas = readFileSync(
      join(SRC, "features", "sessions", "schemas.ts"),
      "utf8",
    );
    expect(code).toContain("getSessionId()");
    expect(stripComments(schemas)).not.toMatch(/\buserId\b|\btoken\b/);
    expect(code).not.toMatch(/\buserId\b|\btoken\b/);
  });
});

describe("src/features/demo/visitorLogin.ts (o arquivo real, ação pública)", () => {
  const source = readFileSync(
    join(SRC, "features", "demo", "visitorLogin.ts"),
    "utf8",
  );
  const code = stripComments(source);

  it("começa com 'use server' e exporta só signInAsVisitorAction (função async)", () => {
    expect(startsWithUseServer(source)).toBe(true);
    expect(code.match(/^export\s/gm)).toHaveLength(1);
    expect(code).toMatch(
      /^export\s+async\s+function\s+signInAsVisitorAction\b/m,
    );
  });

  it("a primeira instrução do corpo é a recusa fora do modo demo (nada de banco, ambiente ou cookie antes)", () => {
    const start = code.indexOf("export async function signInAsVisitorAction");
    const body = code.slice(code.indexOf("{", code.indexOf("> {", start)) + 1);
    expect(body.trimStart()).toMatch(/^if \(!isDemoMode\(\)\) return fail\(/);
  });

  it("a senha nunca sai: só é lida do ambiente do servidor, depois do limite, e só vai ao signInEmail", () => {
    expect(code.match(/\bpassword\b/g)?.length).toBeGreaterThan(0);
    // O valor lido do ambiente aparece em `body: { email, password }` e na checagem, nunca num retorno.
    expect(code).not.toMatch(/ok\(\{[^}]*password/);
    expect(code).not.toMatch(/fail\([^)]*password/);
    expect(code).not.toMatch(/logServerError\([^)]*password/);
    expect(code.indexOf("takeVisitorLoginSlot(")).toBeLessThan(
      code.indexOf("process.env"),
    );
  });
});

describe("hasUseServerDirective", () => {
  it("vê a diretiva de arquivo, com aspas simples ou duplas, depois de comentário", () => {
    expect(hasUseServerDirective(`"use server";\nexport {}`)).toBe(true);
    expect(hasUseServerDirective(`// ações\n'use server'\n`)).toBe(true);
  });

  it("vê a diretiva inline dentro de função", () => {
    expect(
      hasUseServerDirective(
        `export function a() {\n  async function b() {\n    "use server";\n  }\n}`,
      ),
    ).toBe(true);
  });

  it("ignora comentário, 'use client' e texto no meio de uma frase", () => {
    expect(hasUseServerDirective(`// "use server"\n`)).toBe(false);
    expect(hasUseServerDirective(`/* "use server" */`)).toBe(false);
    expect(hasUseServerDirective(`"use client";\nexport {}`)).toBe(false);
    expect(
      hasUseServerDirective(`const x = 'não use "use server" aqui';`),
    ).toBe(false);
  });
});
