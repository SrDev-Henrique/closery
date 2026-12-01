/**
 * Guarda do Motion (emenda de 2026-11-27, ampliada em 2026-12-01; ui-rules §9, library-docs §23). Varre os
 * `.ts` e `.tsx` de `src/` (fora os testes) e recusa: (1) o `motion` pronto, o `framer-motion` e o
 * `motion/react-client` (só o `m`, dentro do LazyMotion); (2) nos arquivos que importam o Motion, número de
 * duração ou de mola e curva escrita no lugar dos nomes de `src/lib/motion.ts` (o único arquivo com os
 * números), e `duration-[…]`, `ease-[…]` ou `cubic-bezier` literais em classes; (3) em todo o `src`, transição
 * de CSS de uma propriedade de layout (`left`, `width`, `top`, `height`…) em classe: ela reflui a página a
 * cada quadro, e o que se move anima por `transform` (os arquivos de `LAYOUT_TRANSITION_EXEMPT` são código de
 * fora desta emenda). E confere que o RootLayout põe o MotionProvider no <body> e continua com um script só
 * (o do tema).
 *
 * Rodar: `bunx vitest run src/app/motionUsage.test.ts`
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(import.meta.dirname, "..");

/** Os arquivos com os números (chave relativa a `src/`, com `/`). */
const TOKEN_FILES: ReadonlySet<string> = new Set(["lib/motion.ts"]);

/**
 * Arquivos que ainda animam propriedade de layout por CSS e ficam fora desta emenda: o `sidebar` do shadcn
 * e o `metric-card` do kokonutui. O teste "a lista de exceção só tem arquivos que ainda violam" tira da
 * lista quem for corrigido.
 */
const LAYOUT_TRANSITION_EXEMPT: ReadonlySet<string> = new Set([
  "components/ui/sidebar.tsx",
  "components/kokonutui/metric-card.tsx",
]);

/** As propriedades que mexem no layout (animar uma delas por transição de CSS reflui a página). */
const LAYOUT_TRANSITION_PROPS: ReadonlySet<string> = new Set([
  "left",
  "right",
  "top",
  "bottom",
  "inset",
  "width",
  "height",
  "margin",
  "padding",
  "gap",
  "flex-grow",
  "flex-basis",
]);

const MOTION_IMPORT = /from\s+["']motion\/react(?:-m)?["']/;

const ANYWHERE: readonly (readonly [string, RegExp])[] = [
  [
    "motion pronto (use o m de motion/react-m)",
    /import\s*\{[^}]*\bmotion\b[^}]*\}\s*from\s*["']motion\/react["']/,
  ],
  ["framer-motion direto", /from\s+["']framer-motion["']/],
  ["motion/react-client", /from\s+["']motion\/react-client["']/],
];

const IN_MOTION_FILES: readonly (readonly [string, RegExp])[] = [
  [
    "número de duração ou mola fora de src/lib/motion.ts",
    /\b(?:duration|visualDuration|stiffness|damping|mass|bounce|delay|repeatDelay)\s*:\s*-?\.?\d/,
  ],
  ["curva fora de src/lib/motion.ts", /\bease\s*:\s*[["'`]/],
  [
    "duração ou curva literal em classe (use o token de src/lib/motion.ts)",
    /\bduration-\[|\bease-\[|cubic-bezier/,
  ],
];

const LAYOUT_TRANSITION_RULE =
  "transição de CSS de left/width/top/height em classe (anime por transform)";

function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'`])\/\/[^\n]*/g, "$1");
}

/** As propriedades de layout que o código lista em `transition-[…]` ou em `[transition-property:…]`. */
function layoutTransitions(source: string): string[] {
  const code = stripComments(source);
  const lists = [
    ...code.matchAll(/\btransition-\[([^\]]+)\]/g),
    ...code.matchAll(/\[transition-property:([^\]]+)\]/g),
  ].map((match) => match[1] ?? "");
  return lists.flatMap((list) =>
    list
      .split(",")
      .map((property) => property.trim())
      .filter((property) => LAYOUT_TRANSITION_PROPS.has(property)),
  );
}

/** Os nomes das regras que o código reprova (vazio = limpo). */
function motionViolations(source: string, key = ""): string[] {
  const code = stripComments(source);
  const found = ANYWHERE.filter(([, rule]) => rule.test(code)).map(
    ([name]) => name,
  );
  if (MOTION_IMPORT.test(code) && !TOKEN_FILES.has(key)) {
    for (const [name, rule] of IN_MOTION_FILES) {
      if (rule.test(code)) found.push(name);
    }
  }
  if (
    !LAYOUT_TRANSITION_EXEMPT.has(key) &&
    layoutTransitions(source).length > 0
  ) {
    found.push(LAYOUT_TRANSITION_RULE);
  }
  return found;
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.(ts|tsx)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name)
      ? [full]
      : [];
  });
}

const files = sourceFiles(SRC).map((file) => ({
  key: relative(SRC, file).split("\\").join("/"),
  source: readFileSync(file, "utf8"),
}));

const motionFiles = files
  .filter(({ source }) => MOTION_IMPORT.test(stripComments(source)))
  .map(({ key }) => key)
  .sort();

const M = 'import * as m from "motion/react-m";\n';

describe("motionUsage", () => {
  it("as regras: o que pegam", () => {
    expect(motionViolations('import { motion } from "motion/react";')).toEqual([
      "motion pronto (use o m de motion/react-m)",
    ]);
    expect(
      motionViolations(
        'import { AnimatePresence, motion } from "motion/react";',
      ),
    ).toEqual(["motion pronto (use o m de motion/react-m)"]);
    expect(motionViolations('import { m } from "framer-motion";')).toEqual([
      "framer-motion direto",
    ]);
    expect(
      motionViolations('import * as m from "motion/react-client";'),
    ).toEqual(["motion/react-client"]);
    expect(
      motionViolations(`${M}<m.div transition={{ duration: 0.3 }} />`),
    ).toEqual(["número de duração ou mola fora de src/lib/motion.ts"]);
    expect(
      motionViolations(
        `${M}<m.div transition={{ type: "spring", bounce: .2 }} />`,
      ),
    ).toEqual(["número de duração ou mola fora de src/lib/motion.ts"]);
    expect(
      motionViolations(
        `${M}<m.div transition={{ ease: [0.2, 0.8, 0.2, 1] }} />`,
      ),
    ).toEqual(["curva fora de src/lib/motion.ts"]);
    expect(
      motionViolations(`${M}<m.div transition={{ ease: "easeOut" }} />`),
    ).toEqual(["curva fora de src/lib/motion.ts"]);
  });

  it("as regras: classe de transição de layout, em qualquer arquivo", () => {
    expect(
      motionViolations(
        '<span className="transition-[left,width] ease-linear" />',
      ),
    ).toEqual([LAYOUT_TRANSITION_RULE]);
    expect(
      motionViolations('<span className="transition-[top,opacity]" />'),
    ).toEqual([LAYOUT_TRANSITION_RULE]);
    expect(
      motionViolations('<span className="transition-[height]" />'),
    ).toEqual([LAYOUT_TRANSITION_RULE]);
    expect(
      motionViolations(
        '<span className="[transition-property:width,opacity]" />',
      ),
    ).toEqual([LAYOUT_TRANSITION_RULE]);
    // Uma classe com várias propriedades é um achado só, mesmo com duas de layout.
    expect(
      motionViolations('<span className="transition-[left,right,width]" />'),
    ).toEqual([LAYOUT_TRANSITION_RULE]);
  });

  it("as regras: duração e curva literais em classe, só em arquivo do Motion", () => {
    const literal =
      "duração ou curva literal em classe (use o token de src/lib/motion.ts)";
    expect(
      motionViolations(
        `${M}<span className="transition-colors duration-[250ms]" />`,
      ),
    ).toEqual([literal]);
    expect(
      motionViolations(
        `${M}<span className="ease-[cubic-bezier(.3,1.25,.4,1)]" />`,
      ),
    ).toEqual([literal]);
    // Os dois defeitos do `segmented.tsx` de antes: dois achados, um de cada regra.
    expect(
      motionViolations(
        `${M}<span className="transition-[left,width] duration-[400ms] ease-[cubic-bezier(.3,1.25,.4,1)]" />`,
      ),
    ).toEqual([literal, LAYOUT_TRANSITION_RULE]);
    // Sem importar o Motion, a classe é de CSS puro (o `metric-card`, o `spending-ring`).
    expect(
      motionViolations(
        '<span className="transition-colors duration-[250ms] ease-[cubic-bezier(.23,1,.32,1)]" />',
      ),
    ).toEqual([]);
  });

  it("as regras: o que poupam", () => {
    expect(
      motionViolations(
        'import { type HTMLMotionProps, useSpring } from "motion/react";\nconst x = useSpring(0, MOTION_SPRING.knob);',
      ),
    ).toEqual([]);
    expect(
      motionViolations(
        `${M}<m.div transition={MOTION_SPRING.press} animate={{ x: 0, opacity: 1 }} />`,
      ),
    ).toEqual([]);
    expect(
      motionViolations(`${M}// duration: 3 só num comentário\n<m.div />`),
    ).toEqual([]);
    // Sem importar o Motion, um número de duração é de outra coisa (o toast do sonner).
    expect(
      motionViolations('toast.success("Salvo", { duration: 6000 });'),
    ).toEqual([]);
    // O arquivo dos tokens pode (e deve) ter os números.
    expect(
      motionViolations(
        'import type { Transition } from "motion/react";\nexport const X = { duration: 0.2, ease: [0.2, 0.8, 0.2, 1] };',
        "lib/motion.ts",
      ),
    ).toEqual([]);
    // Transição de propriedade que não é de layout, e `stroke-width` não é `width`.
    for (const klass of [
      "transition-colors",
      "transition-transform",
      "transition-[opacity]",
      "transition-[filter]",
      "transition-[stroke-width,opacity]",
      "transition-[opacity,translate]",
      "transition-[color,background-color,border-color,outline-color,box-shadow,opacity,translate,scale]",
      "[transition-property:background-color,color,scale]",
    ]) {
      expect(motionViolations(`<span className="${klass}" />`), klass).toEqual(
        [],
      );
    }
    // Comentário não conta.
    expect(
      motionViolations("// antes: transition-[left,width]\nconst a = 1;"),
    ).toEqual([]);
    // Os arquivos da lista de exceção passam.
    expect(
      motionViolations(
        '<span className="transition-[width]" />',
        "components/ui/sidebar.tsx",
      ),
    ).toEqual([]);
  });

  it("nenhum arquivo de src/ viola", () => {
    const violations = files.flatMap(({ key, source }) =>
      motionViolations(source, key).map((name) => `${key}: ${name}`),
    );
    expect(violations).toEqual([]);
  });

  it("a lista de exceção só tem arquivos que ainda violam", () => {
    for (const key of LAYOUT_TRANSITION_EXEMPT) {
      const file = files.find((entry) => entry.key === key);
      expect(file, `${key} não existe mais: tire da lista`).toBeDefined();
      expect(
        layoutTransitions(file?.source ?? ""),
        `${key} já não anima layout por CSS: tire da lista`,
      ).not.toHaveLength(0);
    }
  });

  it("os componentes que se mexem usam o Motion (M1 e M2)", () => {
    expect(motionFiles).toEqual(
      expect.arrayContaining([
        "components/app-shell/ThemeSwitch.tsx",
        "components/motion/MotionProvider.tsx",
        "components/motion/PressButton.tsx",
        "components/passagens/SectorColorFade.tsx",
        "components/ui/segmented.tsx",
        "components/ui/sheet.tsx",
        "components/ui/tooltip.tsx",
        "lib/motion.ts",
      ]),
    );
  });

  it("o RootLayout põe o MotionProvider no <body>, por fora do TooltipProvider e do Toaster, com um script só (o do tema)", () => {
    const layout = stripComments(
      readFileSync(join(SRC, "app", "layout.tsx"), "utf8"),
    );
    expect(layout).toContain(
      'import { MotionProvider } from "@/components/motion/MotionProvider";',
    );
    expect(layout).toMatch(
      /<body[^>]*>\s*<MotionProvider>\s*<TooltipProvider>\{children\}<\/TooltipProvider>\s*<Toaster \/>\s*<\/MotionProvider>\s*<\/body>/,
    );
    expect(layout.match(/<script\b/g) ?? []).toHaveLength(1);
  });
});
