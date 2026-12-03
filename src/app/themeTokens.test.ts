/**
 * Guarda dos tokens de tema (hotfix das regressões, PT-01, PA-02 e TR-06). Duas regras:
 *
 * (a) Todo utilitário de cor (`bg-`, `text-`, `border-`, `ring-`, `outline-`, `fill-`, `stroke-`, `divide-`,
 *     `placeholder-`, `caret-`, `accent-`, `decoration-`, `shadow-`, com qualquer variante antes) usado nos `.tsx` de
 *     `src/components`, `src/app`, `src/features` e `src/lib` (`.ts` e `.tsx`, fora testes e `.d.ts`) tem de gerar CSS. Quem decide é o compilador do próprio Tailwind
 *     (`compile` de `@tailwindcss/node`, sobre o `globals.css` real): um candidato que não acrescenta nenhuma regra à
 *     folha (`bg-surface2`, que é nome do protótipo e não existe no app) é recusado. Nenhuma lista de valores que "não
 *     são cor": `text-base`, `border-0`, `shadow-menu` geram CSS e passam sozinhos.
 * (b) Todo `var(--nome)` do `globals.css` aponta para uma propriedade definida (`--nome:`) no próprio `globals.css`.
 *     Ficam fora só as variáveis que não vêm do arquivo (lista `EXTERNAL_VARS`).
 *
 * Rodar: `bunx vitest run src/app/themeTokens.test.ts`
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { compile } from "@tailwindcss/node";
import { beforeAll, describe, expect, it } from "vitest";

import { stripComments } from "../../test/actionGuards";

const SRC = join(import.meta.dirname, "..");
const GLOBALS = join(import.meta.dirname, "globals.css");

const COLOR_PREFIXES = [
  "bg",
  "text",
  "border",
  "ring",
  "outline",
  "fill",
  "stroke",
  "divide",
  "placeholder",
  "caret",
  "accent",
  "decoration",
  "shadow",
];

/** Variáveis que o `globals.css` usa e não define nele: cada uma com a origem. */
const EXTERNAL_VARS: readonly { pattern: RegExp; reason: string }[] = [
  { pattern: /^--tw-/, reason: "variáveis internas do Tailwind" },
  { pattern: /^--spacing$/, reason: "escala de espaçamento do Tailwind" },
  { pattern: /^--default-/, reason: "padrões do tema do Tailwind" },
  {
    pattern: /^--font-/,
    reason: "fontes do next/font, injetadas no <html> em runtime",
  },
];

/** A parte do utilitário de um token, sem as variantes (`dark:hover:` etc.) nem o `!`. */
function utilityOf(token: string): string {
  let depth = 0;
  let last = 0;
  for (let i = 0; i < token.length; i++) {
    const ch = token[i];
    if (ch === "[" || ch === "(") depth++;
    else if (ch === "]" || ch === ")") depth--;
    else if (ch === ":" && depth === 0) last = i + 1;
  }
  return token.slice(last).replace(/^!/, "").replace(/!$/, "");
}

/** Classes candidatas a utilitário de cor, no texto (comentários fora). */
function colorCandidates(source: string): string[] {
  const found = new Set<string>();
  for (const token of stripComments(source).split(/[\s"'`{}]+/)) {
    if (!token || /[(),;=<>]/.test(token.replace(/\[[^\]]*\]/g, ""))) continue;
    const utility = utilityOf(token);
    if (COLOR_PREFIXES.some((prefix) => utility.startsWith(`${prefix}-`))) {
      found.add(token);
    }
  }
  return [...found];
}

type Builder = (candidate: string) => boolean;

/** Cria o verificador: `true` quando o candidato acrescenta alguma regra à folha do Tailwind. */
async function createGeneratesCss(css: string): Promise<Builder> {
  const compiler = await compile(css, {
    base: join(import.meta.dirname),
    onDependency: () => {},
  });
  let size = compiler.build([]).length;
  // O `build` acumula candidatos: só o tamanho novo diz se o candidato gerou regra, e um repetido não cresce.
  const seen = new Map<string, boolean>();
  return (candidate) => {
    const known = seen.get(candidate);
    if (known !== undefined) return known;
    const next = compiler.build([candidate]).length;
    const generated = next > size;
    size = next;
    seen.set(candidate, generated);
    return generated;
  };
}

/** As classes de cor do código que não geram CSS. */
function deadColorClasses(source: string, generatesCss: Builder): string[] {
  return colorCandidates(source).filter((c) => !generatesCss(c));
}

/** Os `var(--x)` do CSS que não têm definição nele nem estão na lista de externas. */
function undefinedVars(css: string): string[] {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const defined = new Set(
    [...clean.matchAll(/(--[\w-]+)\s*:/g)].map((match) => match[1]),
  );
  const used = [...clean.matchAll(/var\(\s*(--[\w-]+)/g)].map(
    (match) => match[1],
  );
  return [
    ...new Set(
      used.filter(
        (name) =>
          !defined.has(name) &&
          !EXTERNAL_VARS.some(({ pattern }) => pattern.test(name)),
      ),
    ),
  ];
}

/** `.ts` e `.tsx` de produção: fora os testes e os `.d.ts`. */
function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.tsx?$/.test(entry.name) &&
      !/\.(test|spec)\.tsx?$/.test(entry.name) &&
      !entry.name.endsWith(".d.ts")
      ? [full]
      : [];
  });
}

/** As pastas varridas pela regra (a). */
const SCANNED_DIRS = ["components", "app", "features", "lib"] as const;
const scannedFiles = () =>
  SCANNED_DIRS.flatMap((dir) => sourceFiles(join(SRC, dir)));

const globalsCss = readFileSync(GLOBALS, "utf8");

describe("regra (a): utilitário de cor que gera CSS", () => {
  let generatesCss: Builder;
  beforeAll(async () => {
    generatesCss = await createGeneratesCss(globalsCss);
  });

  it("recusa o nome do protótipo que não existe no app", () => {
    expect(
      deadColorClasses(`<i className="bg-surface2" />`, generatesCss),
    ).toEqual(["bg-surface2"]);
    expect(
      deadColorClasses(
        `<i className="hover:bg-surface2 data-highlighted:bg-surface2" />`,
        generatesCss,
      ),
    ).toEqual(["hover:bg-surface2", "data-highlighted:bg-surface2"]);
  });

  it("aceita tokens do app, com variante, e valores que não são cor", () => {
    expect(
      deadColorClasses(
        `<i className="bg-accent data-highlighted:bg-accent dark:hover:text-foreground text-base border-0 outline-none shadow-menu border-muted-foreground/60" />`,
        generatesCss,
      ),
    ).toEqual([]);
  });

  it("aceita os tokens novos da passagem refeita: danger, aviso fixo e as sombras da barra e do toast", () => {
    expect(
      deadColorClasses(
        `<i className="bg-danger hover:bg-danger-hover text-danger-foreground bg-on-pastel-warning-soft text-on-pastel-warning shadow-bar shadow-toast" />`,
        generatesCss,
      ),
    ).toEqual([]);
  });

  it("aceita as sombras do Dialog e do preview (SF-E18) e recusa o nome do protótipo, que não existe no app", () => {
    expect(
      deadColorClasses(
        `<i className="shadow-dialog shadow-preview" />`,
        generatesCss,
      ),
    ).toEqual([]);
    expect(
      deadColorClasses(
        `<i className="shadow-dlgSh shadow-previewSh" />`,
        generatesCss,
      ),
    ).toEqual(["shadow-dlgSh", "shadow-previewSh"]);
  });

  it("aceita os tokens do Quadro de Solicitações: a coluna e a sombra do cartão", () => {
    expect(
      deadColorClasses(
        `<i className="bg-column text-foreground text-muted-foreground bg-card shadow-card" />`,
        generatesCss,
      ),
    ).toEqual([]);
  });

  it("recusa o nome do protótipo da coluna (`--col`) e da sombra (`--cardSh`), que não existem no app", () => {
    expect(
      deadColorClasses(`<i className="bg-col shadow-cardSh" />`, generatesCss),
    ).toEqual(["bg-col", "shadow-cardSh"]);
  });

  it("ignora comentários e texto que não é classe", () => {
    expect(
      deadColorClasses(
        `// bg-surface2\n/* text-nada */\nconst a = f(bg-x);`,
        generatesCss,
      ),
    ).toEqual([]);
  });

  it("anti-vacuidade: acha os arquivos e as classes que deve varrer", () => {
    const files = scannedFiles();
    expect(files.some((file) => file.endsWith("statusStyle.ts"))).toBe(true);
    expect(files.length).toBeGreaterThanOrEqual(100);
    const all = files.flatMap((file) =>
      colorCandidates(readFileSync(file, "utf8")),
    );
    expect(all.length).toBeGreaterThanOrEqual(500);
    expect(all).toContain("bg-card");
  });

  it("nenhum .ts/.tsx de components, app, features e lib usa classe de cor que não gera CSS", () => {
    const offenders = scannedFiles().flatMap((file) =>
      deadColorClasses(readFileSync(file, "utf8"), generatesCss).map(
        (token) => `${relative(SRC, file).replaceAll("\\", "/")}: ${token}`,
      ),
    );
    expect(offenders).toEqual([]);
  });
});

describe("regra (b): var(--x) com definição", () => {
  it("recusa a variável do protótipo que não existe no app", () => {
    expect(
      undefinedVars(":root { --shadow-menu: 0 0 0 1px var(--line); }"),
    ).toEqual(["--line"]);
  });

  it("aceita variável definida, a do Tailwind e a das fontes", () => {
    expect(
      undefinedVars(
        ":root { --border: red; --a: 0 0 0 1px var(--border); --b: var(--tw-ring-color); --c: var(--font-satoshi); }",
      ),
    ).toEqual([]);
  });

  it("o globals.css não referencia variável sem definição", () => {
    expect(globalsCss).toContain("--shadow-menu");
    expect(undefinedVars(globalsCss)).toEqual([]);
  });
});
