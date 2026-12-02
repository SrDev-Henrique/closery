import { cn } from "cn";
import { describe, expect, it } from "vitest";

import { buttonVariants } from "@/components/ui/button";

const VARIANTS = [
  "default",
  "outline",
  "secondary",
  "ghost",
  "destructive",
  "link",
  "surface",
  "on-pastel",
  "on-pastel-secondary",
  "danger-soft",
  "danger-solid",
  "accent",
] as const;

const SIZES = [
  "default",
  "xs",
  "sm",
  "lg",
  "icon",
  "icon-xs",
  "icon-sm",
  "icon-lg",
  "pill",
  "pill-md",
  "pill-lg",
  "pill-sm",
  "pill-dialog",
  "icon-pill",
] as const;

function classesOf(options: Parameters<typeof buttonVariants>[0]): string[] {
  return buttonVariants(options).split(/\s+/);
}

describe("buttonVariants — forma de pílula (C-V2)", () => {
  it.each(SIZES)("size=%s é rounded-full", (size) => {
    expect(classesOf({ size })).toContain("rounded-full");
  });

  it.each(
    SIZES,
  )("size=%s não carrega raio próprio (nenhum rounded-lg nem rounded-[min(...)])", (size) => {
    const radii = classesOf({ size }).filter((name) =>
      name.includes("rounded"),
    );
    expect(radii).toEqual(["rounded-full"]);
  });

  it.each(
    VARIANTS,
  )("variant=%s mantém a pílula e o anel de foco", (variant) => {
    const classes = classesOf({ variant });
    expect(classes).toContain("rounded-full");
    expect(classes).toContain("focus-visible:ring-3");
  });
});

describe("buttonVariants — variantes novas só com tokens", () => {
  it("surface usa card e vai para accent no hover", () => {
    const classes = classesOf({ variant: "surface" });
    expect(classes).toEqual(
      expect.arrayContaining([
        "bg-card",
        "text-card-foreground",
        "hover:bg-accent",
      ]),
    );
  });

  it("on-pastel usa tinta e texto fixos e, no <Link> cru, encolhe ao apertar pelo CSS", () => {
    const classes = classesOf({ variant: "on-pastel" });
    expect(classes).toEqual(
      expect.arrayContaining([
        "bg-on-pastel",
        "text-on-pastel-ink",
        "active:not-data-[press]:scale-[.97]",
      ]),
    );
    expect(classes).not.toContain("active:scale-[.97]");
  });

  it("a base não transiciona o transform (é do Motion) e o aperto de CSS só vale sem data-press", () => {
    const classes = classesOf({});
    expect(classes).not.toContain("transition-all");
    expect(classes).toContain(
      "transition-[color,background-color,border-color,outline-color,box-shadow,opacity,translate,scale]",
    );
    expect(classes).toContain(
      "active:not-aria-[haspopup]:not-data-[press]:translate-y-px",
    );
    expect(classes).not.toContain("active:not-aria-[haspopup]:translate-y-px");
  });

  it("on-pastel-secondary usa o fundo translúcido e o hover próprio", () => {
    const classes = classesOf({ variant: "on-pastel-secondary" });
    expect(classes).toEqual(
      expect.arrayContaining([
        "bg-on-pastel-secondary",
        "hover:bg-on-pastel-secondary-hover",
        "text-on-pastel",
      ]),
    );
  });

  it("danger-soft usa só os tokens danger (fundo, hover e tinta), com a borda transparente das outras variantes", () => {
    const classes = classesOf({ variant: "danger-soft" });
    expect(classes).toEqual(
      expect.arrayContaining([
        "bg-danger",
        "hover:bg-danger-hover",
        "text-danger-foreground",
        "border-transparent",
      ]),
    );
  });

  it("danger-soft nunca usa bg-destructive/N: o fundo translúcido do destructive fica abaixo do AA no hover (T9)", () => {
    expect(
      classesOf({ variant: "danger-soft" }).filter((name) =>
        /(?:^|:)bg-destructive(?:[/]|$)/.test(name),
      ),
    ).toEqual([]);
  });

  it("danger-soft dentro do cn com o size pill: continua pílula, sem dois fundos", () => {
    const classes = cn(
      buttonVariants({ variant: "danger-soft", size: "pill" }),
      "h-10",
    ).split(/\s+/);
    expect(classes).toContain("rounded-full");
    expect(classes).toContain("h-10");
    expect(classes).not.toContain("h-12");
    expect(classes.filter((name) => /^bg-/.test(name))).toEqual([
      "bg-clip-padding",
      "bg-danger",
    ]);
  });

  it("nenhuma variante usa hex cru nem cor crua do Tailwind", () => {
    for (const variant of VARIANTS) {
      expect(buttonVariants({ variant })).not.toMatch(
        /#[0-9a-f]{3,8}\b|\b(?:bg|text|border|ring)-(?:red|blue|green|yellow|pink|purple|gray|slate|zinc|neutral|stone|amber|orange|white|black)\b/i,
      );
    }
  });
});

describe("buttonVariants — tamanhos novos", () => {
  it("pill: 48px, Satoshi 16px/700, px 22px, gap 10px, ícone de 18px", () => {
    const classes = classesOf({ size: "pill" });
    expect(classes).toEqual(
      expect.arrayContaining([
        "h-12",
        "font-heading",
        "text-base",
        "font-bold",
        "px-[22px]",
        "gap-2.5",
        "[&_svg:not([class*='size-'])]:size-[18px]",
      ]),
    );
  });

  it.each([
    ["pill-md", "h-[52px]"],
    ["pill-lg", "h-14"],
  ] as const)("%s: Satoshi 16px/700, sem borda, altura %s", (size, heightClass) => {
    const classes = classesOf({ size });
    expect(classes).toEqual(
      expect.arrayContaining([
        heightClass,
        "font-heading",
        "text-base",
        "font-bold",
        "border-0",
      ]),
    );
  });

  it("os botões pílula de 20px do protótipo (surface, default e secundários on-pastel) trocam o px pelo cn, sem dois paddings", () => {
    // Protótipo: 22px só nos primários dentro de card colorido; "Ver o
    // dashboard", "Ver solicitações", "Agora não" e "Ver todas as passagens"
    // usam 20px.
    const classes = cn(
      buttonVariants({ variant: "surface", size: "pill" }),
      "px-5",
    ).split(/\s+/);
    expect(classes).toContain("px-5");
    expect(classes).not.toContain("px-[22px]");
  });

  it("icon-pill: redondo de 44px", () => {
    expect(classesOf({ size: "icon-pill" })).toEqual(
      expect.arrayContaining(["size-11", "rounded-full"]),
    );
  });

  it("pill e icon-pill não têm a borda de 1px da base (com o bg-clip-padding, ela encolhia o fundo visível para 46 e 42px)", () => {
    for (const size of ["pill", "icon-pill"] as const) {
      expect(classesOf({ size }), `size=${size}`).toContain("border-0");
    }
  });

  it("a base não traz mais tamanho de texto: cada size declara o seu (sem font-size duplicado)", () => {
    for (const size of SIZES) {
      const fontSizes = classesOf({ size }).filter((name) =>
        /^text-(?:xs|sm|base|lg|\[0\.8rem\]|\[15px\])$/.test(name),
      );
      expect(fontSizes, `size=${size}`).toHaveLength(1);
    }
  });

  it("os tamanhos antigos mantêm o texto de antes", () => {
    expect(classesOf({ size: "default" })).toContain("text-sm");
    expect(classesOf({ size: "xs" })).toContain("text-xs");
    expect(classesOf({ size: "sm" })).toContain("text-[0.8rem]");
    expect(classesOf({ size: "lg" })).toContain("text-sm");
  });
});

describe("buttonVariants — pill-sm e pill-dialog (handoff #5, SF-E7)", () => {
  it("pill-sm: 44px, Satoshi 14px/700, px 18px, gap 8px, sem a borda da base", () => {
    expect(classesOf({ size: "pill-sm" })).toEqual(
      expect.arrayContaining([
        "h-11",
        "gap-2",
        "border-0",
        "px-[18px]",
        "font-heading",
        "text-sm",
        "font-bold",
        "rounded-full",
      ]),
    );
  });

  it("pill-dialog: 48px, Satoshi 15px/700, px 20px, gap 8px, sem a borda da base", () => {
    expect(classesOf({ size: "pill-dialog" })).toEqual(
      expect.arrayContaining([
        "h-12",
        "gap-2",
        "border-0",
        "px-5",
        "font-heading",
        "text-[15px]",
        "font-bold",
        "rounded-full",
      ]),
    );
  });

  it.each([
    "pill-sm",
    "pill-dialog",
  ] as const)("size=%s tem uma altura, um padding horizontal e nenhum max-md: de altura (já é alvo de toque)", (size) => {
    const names = classesOf({ size });
    expect(names.filter((name) => /^(?:max-md:)?h-/.test(name))).toHaveLength(
      1,
    );
    expect(names.filter((name) => /^px-/.test(name))).toHaveLength(1);
  });

  it("o padding do pill-sm troca pelo cn (o 'Ver todas' tem 12px do lado do ícone), sem dois paddings", () => {
    const names = cn(
      buttonVariants({ variant: "surface", size: "pill-sm" }),
      "pl-3",
    ).split(/\s+/);
    expect(names).toContain("pl-3");
    expect(names).toContain("px-[18px]");
    expect(names.indexOf("pl-3")).toBeGreaterThan(names.indexOf("px-[18px]"));
  });

  it("o padding do pill-dialog troca pelo cn sem dois paddings", () => {
    const names = cn(
      buttonVariants({ variant: "accent", size: "pill-dialog" }),
      "px-4",
    ).split(/\s+/);
    expect(names).toContain("px-4");
    expect(names).not.toContain("px-5");
  });
});

describe("buttonVariants — danger-solid e accent (handoff #5, SF-E7)", () => {
  it("danger-solid: fundo danger-foreground, texto card, hover em filtro e desabilitado a .45", () => {
    expect(classesOf({ variant: "danger-solid" })).toEqual(
      expect.arrayContaining([
        "border-transparent",
        "bg-danger-foreground",
        "text-card",
        "hover:brightness-[1.08]",
        "disabled:opacity-45",
      ]),
    );
  });

  it("accent: fundo accent, texto foreground e o mesmo hover em filtro", () => {
    expect(classesOf({ variant: "accent" })).toEqual(
      expect.arrayContaining([
        "border-transparent",
        "bg-accent",
        "text-foreground",
        "hover:brightness-[1.08]",
      ]),
    );
  });

  it.each([
    "danger-solid",
    "accent",
  ] as const)("variant=%s mexe no hover só pelo filtro: nenhum hover:bg-* (o guarda de contraste mede o filtro)", (variant) => {
    expect(
      classesOf({ variant }).filter((name) => /(?:^|:)hover:bg-/.test(name)),
    ).toEqual([]);
  });

  it.each([
    "danger-solid",
    "accent",
  ] as const)("variant=%s não redefine fundo nem tinta para o tema escuro (os tokens já mudam com o tema)", (variant) => {
    expect(
      classesOf({ variant }).filter((name) =>
        /^dark:(?:hover:)?(?:bg|text)-/.test(name),
      ),
    ).toEqual([]);
  });

  it("pelo cn, o danger-solid fica com o desabilitado a .45 e não soma o .50 da base", () => {
    const names = cn(buttonVariants({ variant: "danger-solid" })).split(/\s+/);
    expect(names).toContain("disabled:opacity-45");
    expect(names).not.toContain("disabled:opacity-50");
  });

  it("o accent mantém o desabilitado a .50 da base", () => {
    const names = cn(buttonVariants({ variant: "accent" })).split(/\s+/);
    expect(names).toContain("disabled:opacity-50");
    expect(names).not.toContain("disabled:opacity-45");
  });

  it("só tokens: nenhuma das duas variantes usa hex cru nem cor crua do Tailwind", () => {
    for (const variant of ["danger-solid", "accent"] as const) {
      expect(buttonVariants({ variant })).not.toMatch(
        /#[0-9a-f]{3,8}\b|\b(?:bg|text|border|ring)-(?:red|blue|green|yellow|pink|purple|gray|slate|zinc|neutral|stone|amber|orange|white|black)\b/i,
      );
    }
  });

  it("os nomes de hoje continuam: danger-soft e surface seguem como eram", () => {
    expect(classesOf({ variant: "danger-soft" })).toEqual(
      expect.arrayContaining(["bg-danger", "text-danger-foreground"]),
    );
    expect(classesOf({ variant: "surface" })).toEqual(
      expect.arrayContaining(["bg-card", "hover:bg-accent"]),
    );
  });
});

describe("buttonVariants — outline legível nos dois temas", () => {
  it("a borda do outline é o token dos campos (--input), não o --border: no claro o --border some no fundo da página", () => {
    const classes = classesOf({ variant: "outline" });
    expect(classes).toContain("border-input");
    expect(classes).not.toContain("border-border");
  });
});

describe("buttonVariants — borda transparente só onde não há borda", () => {
  // O `.border-transparent` vem depois do `.border-input` no CSS gerado: com
  // `buttonVariants` cru num <Link> (sem twMerge), ele apagava a borda do outline.
  it("o outline não leva border-transparent; as outras variantes levam", () => {
    expect(classesOf({ variant: "outline" })).not.toContain(
      "border-transparent",
    );
    for (const variant of VARIANTS.filter((v) => v !== "outline")) {
      expect(classesOf({ variant }), `variant=${variant}`).toContain(
        "border-transparent",
      );
    }
  });
});

describe("buttonVariants — foco visível nos cartões coloridos (F1, G1)", () => {
  // Isto só confere as classes. A prova de que o contorno é desenhado é o E2E
  // (`e2e/inicio.spec.ts`, estilo calculado no Chromium), porque a string certa
  // não basta: a base tem `outline-none`, que grava `--tw-outline-style: none`,
  // e o `focus-visible:outline-2` usa `outline-style: var(--tw-outline-style)`.
  // Sem o `focus-visible:outline-solid` o contorno resolve para `none`.
  // O `ring-0!` (importante) apaga o anel da base nos dois caminhos: cru num
  // <Link> (as duas classes ficam e o `.ring-3` venceria pela ordem do CSS) e
  // pelo `cn` (o twMerge trata `ring-0!` e `ring-3` como grupos diferentes e
  // mantém os dois; quem apaga o anel é o `!important` do `ring-0!`).
  it.each([
    "on-pastel",
    "on-pastel-secondary",
  ] as const)("variant=%s usa contorno sólido de 2px com a tinta do pastel, sem o anel ring/50", (variant) => {
    const names = classesOf({ variant });
    expect(names).toContain("focus-visible:outline-solid");
    expect(names).toContain("focus-visible:outline-2");
    expect(names).toContain("focus-visible:outline-offset-2");
    expect(names).toContain("focus-visible:outline-on-pastel");
    expect(names).toContain("focus-visible:ring-0!");
  });

  it.each([
    "on-pastel",
    "on-pastel-secondary",
  ] as const)("variant=%s pelo cn mantém o contorno sólido e o anel apagado", (variant) => {
    const names = cn(buttonVariants({ variant, size: "pill" })).split(/\s+/);
    expect(names).toContain("focus-visible:outline-solid");
    expect(names).toContain("focus-visible:ring-0!");
  });
});

describe("buttonVariants — hover e aberto em accent, não muted (P83)", () => {
  // `--muted` tem o valor do `--card`: dentro de cartão o hover com bg-muted não
  // mudava nada. A prova por estilo calculado é a sonda de hover do C1.
  it("outline: hover e aria-expanded em bg-accent", () => {
    expect(classesOf({ variant: "outline" })).toEqual(
      expect.arrayContaining(["hover:bg-accent", "aria-expanded:bg-accent"]),
    );
  });

  it("ghost: hover e aria-expanded em bg-accent; no escuro, accent/50", () => {
    expect(classesOf({ variant: "ghost" })).toEqual(
      expect.arrayContaining([
        "hover:bg-accent",
        "aria-expanded:bg-accent",
        "dark:hover:bg-accent/50",
      ]),
    );
  });

  it.each(VARIANTS)("variant=%s não usa bg-muted", (variant) => {
    expect(
      classesOf({ variant }).filter((name) =>
        /(?:^|:)bg-muted(?:\/|$)/.test(name),
      ),
    ).toEqual([]);
  });
});
