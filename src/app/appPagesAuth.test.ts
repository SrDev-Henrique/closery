import { existsSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

import { listSourceFiles, stripComments } from "../../test/actionGuards";

// Guarda do grupo (app): o layout não protege a página (o Next roda a página
// mesmo que o layout troque o conteúdo, e o layout não re-renderiza na
// navegação no cliente). Toda página precisa chamar requireUser/requireAdmin
// ela mesma ou num componente que importa direto de "@/components/...". Sob
// admin/ só requireAdmin vale (P27): requireUser deixaria um operador abrir a
// tela do administrador.

const ROOT = process.cwd();
const APP_GROUP = join(ROOT, "src", "app", "(app)");
// O grupo (foco): telas sem o shell (a de Configurar perfil, do primeiro acesso). Ainda pode não existir.
const FOCO_GROUP = join(ROOT, "src", "app", "(foco)");
// O grupo (configuracao): a tela da Configuração inicial, do primeiro administrador, também sem o shell.
const CONFIGURACAO_GROUP = join(ROOT, "src", "app", "(configuracao)");

type PageGuard = "requireUser" | "requireAdmin";
const ANY_GUARD: readonly PageGuard[] = ["requireUser", "requireAdmin"];

function guardCall(accepted: readonly PageGuard[]): RegExp {
  return new RegExp(`\\b(?:${accepted.join("|")})\\s*\\(`);
}

function componentImports(source: string): string[] {
  const found: string[] = [];
  const pattern = /from\s+["']@\/(components\/[^"']+)["']/g;
  for (const match of stripComments(source).matchAll(pattern)) {
    if (match[1]) found.push(match[1]);
  }
  return found;
}

function resolveComponent(path: string): string | null {
  for (const ext of [".tsx", ".ts", "/index.tsx", "/index.ts"]) {
    const file = join(ROOT, "src", `${path}${ext}`);
    if (existsSync(file)) return file;
  }
  return null;
}

// Verdadeiro se a página, ou um componente que ela importa direto, chama um dos
// guardas aceitos.
export function pageCallsAuthGuard(
  pageSource: string,
  readComponent: (path: string) => string | null,
  accepted: readonly PageGuard[] = ANY_GUARD,
): boolean {
  const call = guardCall(accepted);
  if (call.test(stripComments(pageSource))) return true;
  return componentImports(pageSource).some((path) => {
    const source = readComponent(path);
    return source !== null && call.test(stripComments(source));
  });
}

function readComponentFromDisk(path: string): string | null {
  const file = resolveComponent(path);
  return file ? readFileSync(file, "utf8") : null;
}

// Páginas de slot (rota paralela) que só devolvem null: não leem nada, então não
// há o que proteger. A lista é fechada de propósito: uma página nula que não
// esteja aqui continua precisando do portão, e o guarda reprova. Caminhos
// relativos a src/app/(app), com "/". O slot @detalhe tem a página da raiz e,
// desde o PR B, o espelho exato de (app) (library-docs.md §14): página nova do
// grupo entra aqui junto com o espelho dela (routeStructure.test.ts).
export const NULL_SLOT_PAGES: readonly string[] = [
  "@detalhe/page.tsx",
  "@detalhe/admin/page.tsx",
  "@detalhe/admin/destinos/page.tsx",
  "@detalhe/admin/equipe/page.tsx",
  "@detalhe/admin/itens/page.tsx",
  "@detalhe/admin/setores/page.tsx",
  "@detalhe/admin/turnos/page.tsx",
  "@detalhe/bem-vindo/page.tsx",
  "@detalhe/conta/page.tsx",
  "@detalhe/dashboard/page.tsx",
  "@detalhe/passagens/page.tsx",
  "@detalhe/passagens/nova/page.tsx",
  "@detalhe/passagens/[id]/page.tsx",
  "@detalhe/solicitacoes/page.tsx",
  "@detalhe/solicitacoes/[id]/page.tsx",
];

// Verdadeiro só para `export default function Nome() { return null; }`, sem
// nenhum import (comentários não contam).
export function rendersNothing(source: string): boolean {
  return /^export\s+default\s+function\s+[A-Za-z_$][\w$]*\s*\(\s*\)\s*\{\s*return\s+null\s*;?\s*\}\s*;?$/.test(
    stripComments(source).trim(),
  );
}

function findPages(dir: string): string[] {
  return listSourceFiles(dir, (name) => name === "page.tsx");
}

function routeOf(file: string): string {
  return relative(APP_GROUP, file).replaceAll("\\", "/");
}

function isAdminPage(file: string): boolean {
  return routeOf(file).startsWith("admin/");
}

describe("toda página do grupo (app) chama requireUser ou requireAdmin", () => {
  const allPages = findPages(APP_GROUP);
  // As páginas nulas da lista fechada têm a sua própria regra (abaixo).
  const pages = allPages.filter(
    (file) => !NULL_SLOT_PAGES.includes(routeOf(file)),
  );

  it("encontra as páginas guardadas do grupo", () => {
    expect(pages.length).toBeGreaterThanOrEqual(16);
  });

  it("a lista fechada de slots nulos: cada entrada é de um slot, existe e só devolve null", () => {
    expect(new Set(NULL_SLOT_PAGES).size).toBe(NULL_SLOT_PAGES.length);
    for (const route of NULL_SLOT_PAGES) {
      expect(route.startsWith("@"), `${route} não é de um slot`).toBe(true);
      const file = allPages.find((candidate) => routeOf(candidate) === route);
      expect(file, `${route} não existe`).toBeDefined();
      if (file === undefined) continue;
      expect(
        rendersNothing(readFileSync(file, "utf8")),
        `${route} faz mais que devolver null: precisa do portão`,
      ).toBe(true);
    }
  });

  it("o default do slot @detalhe também só devolve null", () => {
    const file = join(APP_GROUP, "@detalhe", "default.tsx");
    expect(existsSync(file)).toBe(true);
    expect(rendersNothing(readFileSync(file, "utf8"))).toBe(true);
  });

  it("inclui a página de cada rota de /admin", () => {
    const routes = pages.map((file) =>
      relative(APP_GROUP, file).replaceAll("\\", "/"),
    );
    for (const route of [
      "admin/page.tsx",
      "admin/setores/page.tsx",
      "admin/turnos/page.tsx",
      "admin/itens/page.tsx",
      "admin/destinos/page.tsx",
      "admin/equipe/page.tsx",
    ]) {
      expect(routes).toContain(route);
    }
  });

  it("inclui a página de cada rota de /passagens", () => {
    const routes = pages.map((file) =>
      relative(APP_GROUP, file).replaceAll("\\", "/"),
    );
    for (const route of [
      "passagens/page.tsx",
      "passagens/nova/page.tsx",
      "passagens/[id]/page.tsx",
    ]) {
      expect(routes).toContain(route);
    }
  });

  it("inclui a página de cada rota de /solicitacoes", () => {
    const routes = pages.map((file) =>
      relative(APP_GROUP, file).replaceAll("\\", "/"),
    );
    for (const route of [
      "solicitacoes/page.tsx",
      "solicitacoes/[id]/page.tsx",
      "@detalhe/(.)solicitacoes/[id]/page.tsx",
    ]) {
      expect(routes).toContain(route);
    }
  });

  it("inclui a página de /dashboard", () => {
    const routes = pages.map((file) =>
      relative(APP_GROUP, file).replaceAll("\\", "/"),
    );
    for (const route of ["dashboard/page.tsx"]) {
      expect(routes).toContain(route);
    }
  });

  it("nenhuma página de /admin exporta metadata (T12)", () => {
    for (const file of pages.filter(isAdminPage)) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(
        /export\s+(const\s+metadata|(async\s+)?function\s+generateMetadata)\b/,
      );
    }
  });

  it.each(
    pages.map((file) => [relative(ROOT, file).replaceAll("\\", "/"), file]),
  )("%s", (name, file) => {
    const admin = isAdminPage(file as string);
    const ok = pageCallsAuthGuard(
      readFileSync(file as string, "utf8"),
      readComponentFromDisk,
      admin ? ["requireAdmin"] : ANY_GUARD,
    );
    expect(
      ok,
      admin
        ? `${name} não chama requireAdmin (nem direto, nem num componente importado de @/components). Sob admin/ só requireAdmin vale.`
        : `${name} não chama requireUser/requireAdmin (nem direto, nem num componente importado de @/components). O layout não protege a página.`,
    ).toBe(true);
  });
});

describe("toda página do grupo (foco) chama requireUser", () => {
  const pages = existsSync(FOCO_GROUP) ? findPages(FOCO_GROUP) : [];

  it("cada página do (foco) chama requireUser/requireAdmin, direto ou num componente de @/components", () => {
    const missing = pages
      .filter(
        (file) =>
          !pageCallsAuthGuard(
            readFileSync(file, "utf8"),
            readComponentFromDisk,
          ),
      )
      .map((file) => relative(ROOT, file).replaceAll("\\", "/"));
    expect(missing).toEqual([]);
  });
});

describe("toda página do grupo (configuracao) chama requireAdmin", () => {
  const pages = existsSync(CONFIGURACAO_GROUP)
    ? findPages(CONFIGURACAO_GROUP)
    : [];

  it("anti-vacuidade: a tela de Configuração existe no grupo", () => {
    expect(
      pages.map((file) => relative(ROOT, file).replaceAll("\\", "/")),
    ).toContain("src/app/(configuracao)/configuracao/page.tsx");
  });

  it("cada página do (configuracao) chama requireAdmin (só o administrador configura a operação), direto ou num componente de @/components", () => {
    const missing = pages
      .filter(
        (file) =>
          !pageCallsAuthGuard(
            readFileSync(file, "utf8"),
            readComponentFromDisk,
            ["requireAdmin"],
          ),
      )
      .map((file) => relative(ROOT, file).replaceAll("\\", "/"));
    expect(missing).toEqual([]);
  });
});

// Só estes arquivos de runtime podem passar `allowIncompleteProfile` ao portão: quem aceita o perfil
// por completar fica de fora do redirecionamento para /perfil/configurar. Uma página nova de (app) que
// copiasse a opção abriria o app inteiro a quem ainda não fez o primeiro acesso. Caminhos relativos a
// src, com "/". (A lista é de arquivos que PODEM usar a opção.)
export const ALLOW_INCOMPLETE_PROFILE_FILES: readonly string[] = [
  // O portão em si: define a opção.
  "lib/auth/session.ts",
  // A sidebar do layout de (app): o /bem-vindo do convidado mostra o shell antes de Configurar perfil.
  "components/app-shell/AuthedSidebar.tsx",
  // O passo da passkey logo depois de criar a conta.
  "app/(app)/bem-vindo/page.tsx",
  // A tela de primeiro acesso (grupo (foco), sem shell).
  "app/(foco)/perfil/configurar/page.tsx",
  // A tela da Configuração inicial (grupo (configuracao), sem shell): o primeiro administrador ainda não fez o
  // perfil (vem depois de Concluir) e ela precisa abrir mesmo assim.
  "app/(configuracao)/configuracao/page.tsx",
  // A action que salva o perfil: é o que a tela de primeiro acesso chama.
  "features/profile/actions.ts",
  // As actions da Configuração inicial: o primeiro administrador ainda não passou pelo Configurar perfil
  // (vem depois de Concluir) e a tela dele, e cada ação dela, precisa abrir mesmo assim.
  "features/onboarding/actions.ts",
];

describe("quem aceita o perfil por completar (allowIncompleteProfile)", () => {
  const SRC_DIR = join(ROOT, "src");
  const using = listSourceFiles(
    SRC_DIR,
    (name) => /.tsx?$/.test(name) && !/.test.tsx?$/.test(name),
  )
    .filter((file) =>
      stripComments(readFileSync(file, "utf8")).includes(
        "allowIncompleteProfile",
      ),
    )
    .map((file) => relative(SRC_DIR, file).replaceAll("\\", "/"))
    .sort();

  it("só os arquivos da lista fechada usam a opção", () => {
    const unexpected = using.filter(
      (path) => !ALLOW_INCOMPLETE_PROFILE_FILES.includes(path),
    );
    expect(
      unexpected,
      `${unexpected.join(", ")} usa allowIncompleteProfile e não está em ALLOW_INCOMPLETE_PROFILE_FILES`,
    ).toEqual([]);
  });

  it("a lista não tem entrada repetida, e os arquivos que já existem de fato usam a opção", () => {
    expect(new Set(ALLOW_INCOMPLETE_PROFILE_FILES).size).toBe(
      ALLOW_INCOMPLETE_PROFILE_FILES.length,
    );
    for (const path of ALLOW_INCOMPLETE_PROFILE_FILES) {
      if (!existsSync(join(SRC_DIR, path))) continue;
      expect(
        using,
        `${path} deixou de usar a opção: tire-o da lista`,
      ).toContain(path);
    }
  });

  it("a página /bem-vindo e a action de perfil estão entre os que usam (o fluxo do convite depende disso)", () => {
    expect(using).toContain("app/(app)/bem-vindo/page.tsx");
    expect(using).toContain("features/profile/actions.ts");
  });

  it("nenhuma página de (app) além do /bem-vindo usa a opção", () => {
    const appPages = using.filter(
      (path) => path.startsWith("app/(app)/") && path.endsWith("page.tsx"),
    );
    expect(appPages).toEqual(["app/(app)/bem-vindo/page.tsx"]);
  });
});

// Só estes arquivos de runtime podem passar `allowIncompleteSetup` ao portão: quem aceita a configuração
// inicial por concluir fica de fora do redirecionamento do administrador para /configuracao. Uma página nova
// de (app) que copiasse a opção abriria o app inteiro ao administrador antes de a operação estar montada.
// Caminhos relativos a src, com "/". (A lista é de arquivos que PODEM usar a opção.)
export const ALLOW_INCOMPLETE_SETUP_FILES: readonly string[] = [
  // O portão em si: define a opção.
  "lib/auth/session.ts",
  // A sidebar do layout de (app): o /bem-vindo do primeiro administrador mostra o shell antes de /configuracao.
  "components/app-shell/AuthedSidebar.tsx",
  // O passo da passkey logo depois de criar a conta.
  "app/(app)/bem-vindo/page.tsx",
  // A tela da Configuração inicial (grupo (configuracao), sem shell).
  "app/(configuracao)/configuracao/page.tsx",
  // As actions da Configuração inicial.
  "features/onboarding/actions.ts",
];

describe("quem aceita a configuração inicial por concluir (allowIncompleteSetup)", () => {
  const SRC_DIR = join(ROOT, "src");
  const using = listSourceFiles(
    SRC_DIR,
    (name) => /.tsx?$/.test(name) && !/.test.tsx?$/.test(name),
  )
    .filter((file) =>
      stripComments(readFileSync(file, "utf8")).includes(
        "allowIncompleteSetup",
      ),
    )
    .map((file) => relative(SRC_DIR, file).replaceAll("\\", "/"))
    .sort();

  it("só os arquivos da lista fechada usam a opção", () => {
    const unexpected = using.filter(
      (path) => !ALLOW_INCOMPLETE_SETUP_FILES.includes(path),
    );
    expect(
      unexpected,
      `${unexpected.join(", ")} usa allowIncompleteSetup e não está em ALLOW_INCOMPLETE_SETUP_FILES`,
    ).toEqual([]);
  });

  it("a lista não tem entrada repetida, e os arquivos que já existem de fato usam a opção", () => {
    expect(new Set(ALLOW_INCOMPLETE_SETUP_FILES).size).toBe(
      ALLOW_INCOMPLETE_SETUP_FILES.length,
    );
    for (const path of ALLOW_INCOMPLETE_SETUP_FILES) {
      if (!existsSync(join(SRC_DIR, path))) continue;
      expect(
        using,
        `${path} deixou de usar a opção: tire-o da lista`,
      ).toContain(path);
    }
  });

  it("o /bem-vindo e a sidebar estão entre os que usam (o fluxo do convite do primeiro administrador depende disso)", () => {
    expect(using).toContain("app/(app)/bem-vindo/page.tsx");
    expect(using).toContain("components/app-shell/AuthedSidebar.tsx");
  });

  it("nenhuma página de (app) além do /bem-vindo usa a opção", () => {
    const appPages = using.filter(
      (path) => path.startsWith("app/(app)/") && path.endsWith("page.tsx"),
    );
    expect(appPages).toEqual(["app/(app)/bem-vindo/page.tsx"]);
  });

  it("a tela de Configuração (fora do shell) e as actions dela usam a opção: é o que a deixa abrir sem redirecionar para si mesma", () => {
    expect(using).toContain("app/(configuracao)/configuracao/page.tsx");
    expect(using).toContain("features/onboarding/actions.ts");
  });

  it("a página de Configurar perfil e a action do perfil NÃO usam a opção (o administrador com a configuração por concluir é levado a /configuracao antes)", () => {
    expect(using).not.toContain("app/(foco)/perfil/configurar/page.tsx");
    expect(using).not.toContain("features/profile/actions.ts");
  });
});

// Só estes arquivos de runtime podem passar `allowPendingTour` ao portão: quem aceita o tour pendente da
// demonstração fica de fora do redirecionamento do administrador para o tour. É para quem NÃO é página (route
// handler); Server Action o portão já dispensa pelo cabeçalho `next-action`. Uma página nova que copiasse a
// opção furaria o tour. Caminhos relativos a src, com "/". (A lista é de arquivos que PODEM usar a opção.)
export const ALLOW_PENDING_TOUR_FILES: readonly string[] = [
  // O portão em si: define a opção.
  "lib/auth/session.ts",
  // O CSV do dashboard: um download, não uma página.
  "app/api/dashboard/export/route.ts",
];

describe("quem aceita o tour pendente (allowPendingTour)", () => {
  const SRC_DIR = join(ROOT, "src");
  const using = listSourceFiles(
    SRC_DIR,
    (name) => /.tsx?$/.test(name) && !/.test.tsx?$/.test(name),
  )
    .filter((file) =>
      stripComments(readFileSync(file, "utf8")).includes("allowPendingTour"),
    )
    .map((file) => relative(SRC_DIR, file).replaceAll("\\", "/"))
    .sort();

  it("só os arquivos da lista fechada usam a opção", () => {
    const unexpected = using.filter(
      (path) => !ALLOW_PENDING_TOUR_FILES.includes(path),
    );
    expect(
      unexpected,
      `${unexpected.join(", ")} usa allowPendingTour e não está em ALLOW_PENDING_TOUR_FILES`,
    ).toEqual([]);
  });

  it("a lista não tem entrada repetida, e os arquivos que já existem de fato usam a opção", () => {
    expect(new Set(ALLOW_PENDING_TOUR_FILES).size).toBe(
      ALLOW_PENDING_TOUR_FILES.length,
    );
    for (const path of ALLOW_PENDING_TOUR_FILES) {
      if (!existsSync(join(SRC_DIR, path))) continue;
      expect(
        using,
        `${path} deixou de usar a opção: tire-o da lista`,
      ).toContain(path);
    }
  });

  it("nenhuma página, de qualquer grupo, usa a opção (página sempre passa pelo tour)", () => {
    expect(using.filter((path) => path.endsWith("page.tsx"))).toEqual([]);
  });
});

describe("pageCallsAuthGuard (o guarda de fato falha)", () => {
  const noComponents = () => null;

  it("página fictícia sem chamada de sessão → false", () => {
    const fake = `export default function Page() { return <p>dados</p>; }`;
    expect(pageCallsAuthGuard(fake, noComponents)).toBe(false);
  });

  it("chamada só em comentário não conta", () => {
    const fake = `// await requireUser();\n/* requireAdmin() */\nexport default function Page() { return null; }`;
    expect(pageCallsAuthGuard(fake, noComponents)).toBe(false);
  });

  it("componente importado sem chamada → false", () => {
    const fake = `import { Lista } from "@/components/x/Lista";\nexport default () => <Lista />;`;
    expect(
      pageCallsAuthGuard(fake, () => "export const Lista = () => null;"),
    ).toBe(false);
  });

  it("chamada na própria página → true", () => {
    const page = `async function C() { await requireUser(); }`;
    expect(pageCallsAuthGuard(page, noComponents)).toBe(true);
  });

  it("chamada no componente importado → true", () => {
    const page = `import { Lista } from "@/components/x/Lista";`;
    expect(pageCallsAuthGuard(page, () => "await requireAdmin();")).toBe(true);
  });

  it("com ['requireAdmin'], só requireUser não basta (página de admin)", () => {
    const page = `async function C() { await requireUser(); }`;
    expect(pageCallsAuthGuard(page, noComponents, ["requireAdmin"])).toBe(
      false,
    );
    const viaComponent = `import { Lista } from "@/components/x/Lista";`;
    expect(
      pageCallsAuthGuard(viaComponent, () => "await requireUser();", [
        "requireAdmin",
      ]),
    ).toBe(false);
  });

  it("com ['requireAdmin'], requireAdmin na página ou no componente passa", () => {
    expect(
      pageCallsAuthGuard("await requireAdmin();", noComponents, [
        "requireAdmin",
      ]),
    ).toBe(true);
    const viaComponent = `import { Lista } from "@/components/x/Lista";`;
    expect(
      pageCallsAuthGuard(viaComponent, () => "await requireAdmin();", [
        "requireAdmin",
      ]),
    ).toBe(true);
  });

  it("requireUser com opções (allowIncompleteProfile) conta como o portão da página", () => {
    expect(
      pageCallsAuthGuard(
        "await requireUser({ allowIncompleteProfile: true });",
        noComponents,
      ),
    ).toBe(true);
  });

  it("requireAdmin com as duas opções (a Configuração inicial) conta como o portão da página", () => {
    expect(
      pageCallsAuthGuard(
        "await requireAdmin({ allowIncompleteProfile: true, allowIncompleteSetup: true });",
        noComponents,
        ["requireAdmin"],
      ),
    ).toBe(true);
  });

  it("o padrão aceita requireUser; um nome parecido não conta", () => {
    expect(pageCallsAuthGuard("await requireUser();", noComponents)).toBe(true);
    expect(pageCallsAuthGuard("await requireUserOrNot();", noComponents)).toBe(
      false,
    );
  });
});

describe("rendersNothing (a lista fechada de slots nulos de fato falha)", () => {
  it("a página nula de verdade → true", () => {
    expect(
      rendersNothing(`export default function Default() { return null; }`),
    ).toBe(true);
    expect(
      rendersNothing(
        `// slot vazio\nexport default function Nada() {\n  return null\n}\n`,
      ),
    ).toBe(true);
  });

  it("com import → false", () => {
    expect(
      rendersNothing(
        `import { x } from "@/lib/x";\nexport default function Page() { return null; }`,
      ),
    ).toBe(false);
  });

  it("com JSX → false", () => {
    expect(
      rendersNothing(`export default function Page() { return <p>oi</p>; }`),
    ).toBe(false);
  });

  it("com requireUser ou outra instrução → false", () => {
    expect(
      rendersNothing(
        `export default async function Page() { await requireUser(); return null; }`,
      ),
    ).toBe(false);
  });

  it("com dois exports → false", () => {
    expect(
      rendersNothing(
        `export const metadata = {};\nexport default function Page() { return null; }`,
      ),
    ).toBe(false);
    expect(
      rendersNothing(
        `export default function Page() { return null; }\nexport const x = 1;`,
      ),
    ).toBe(false);
  });

  it("função de seta ou export nomeado → false (o formato é um só)", () => {
    expect(rendersNothing(`export default () => null;`)).toBe(false);
    expect(rendersNothing(`export function Page() { return null; }`)).toBe(
      false,
    );
  });

  it("devolver outra coisa que não null → false", () => {
    expect(
      rendersNothing(`export default function Page() { return undefined; }`),
    ).toBe(false);
    expect(
      rendersNothing(`export default function Page() { return <></>; }`),
    ).toBe(false);
  });

  it("o return null só em comentário não conta", () => {
    expect(
      rendersNothing(
        `export default function Page() { /* return null; */ return <p />; }`,
      ),
    ).toBe(false);
  });

  it("vazio → false", () => {
    expect(rendersNothing("")).toBe(false);
  });

  it("uma página nula que NÃO está na lista continua sem portão: o guarda a reprova", () => {
    const nullPage = `export default function Page() { return null; }`;
    expect(pageCallsAuthGuard(nullPage, () => null)).toBe(false);
  });
});
