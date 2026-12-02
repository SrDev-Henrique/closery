import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Badge, badgeVariants } from "./badge";

function badge(text: string): HTMLElement {
  return screen.getByText(text);
}

describe("Badge — forma", () => {
  it("é pílula e nunca quebra linha", () => {
    render(<Badge>Rascunho</Badge>);
    expect(badge("Rascunho")).toHaveClass("rounded-full", "whitespace-nowrap");
    expect(badge("Rascunho")).not.toHaveClass("rounded-4xl");
  });

  it("o tamanho padrão continua com 20px (h-5), text-xs e font-medium", () => {
    render(<Badge>Padrão</Badge>);
    expect(badge("Padrão")).toHaveClass(
      "h-5",
      "px-2",
      "text-xs",
      "font-medium",
    );
  });

  it("size=md tem 24px, px 10px, 12px/600 e não carrega o h-5", () => {
    render(<Badge size="md">Médio</Badge>);
    const el = badge("Médio");
    expect(el).toHaveClass("h-6", "px-2.5", "text-xs", "font-semibold");
    expect(el).not.toHaveClass("h-5");
    expect(el).not.toHaveClass("font-medium");
  });

  it("size=md não tem a borda de 1px da base: o padding de 10px é a folga toda, como no protótipo", () => {
    render(<Badge size="md">Sem borda</Badge>);
    expect(badge("Sem borda")).toHaveClass("border-0");
  });

  it("size=lg tem 26px, padding de 11px, 12,5px/600, gap de 6px e ícone de 13px (sem h-7 nem px-2.5)", () => {
    render(<Badge size="lg">Grande</Badge>);
    const el = badge("Grande");
    expect(el).toHaveClass(
      "h-[26px]",
      "px-[11px]",
      "gap-1.5",
      "text-[12.5px]",
      "font-semibold",
      "border-0",
      "leading-[normal]",
      "[&>svg]:size-[13px]!",
    );
    expect(el).not.toHaveClass(
      "h-5",
      "h-6",
      "h-7",
      "px-2.5",
      "text-xs",
      "gap-1",
    );
    expect(badgeVariants({})).toContain("h-5");
    expect(badgeVariants({ size: "md" })).toContain("h-6");
  });

  it("size=sm tem 22px, padding de 9px, 11,5px/600, gap de 5px e ícone de 11px (o selo 'Era X')", () => {
    render(<Badge size="sm">Era 18</Badge>);
    const el = badge("Era 18");
    expect(el).toHaveClass(
      "h-[22px]",
      "px-[9px]",
      "gap-[5px]",
      "text-[11.5px]",
      "font-semibold",
      "border-0",
      "leading-[normal]",
      "[&>svg]:size-[11px]!",
    );
    for (const name of ["h-5", "h-6", "text-xs", "gap-1", "px-2"]) {
      expect(el, name).not.toHaveClass(name);
    }
  });

  it("size=xl tem 28px, padding de 12px, 13px/600, gap de 6px e ícone de 14px (o selo 'Corrigida')", () => {
    render(<Badge size="xl">Corrigida</Badge>);
    const el = badge("Corrigida");
    expect(el).toHaveClass(
      "h-7",
      "px-3",
      "gap-1.5",
      "text-[13px]",
      "font-semibold",
      "border-0",
      "leading-[normal]",
      "[&>svg]:size-[14px]!",
    );
    for (const name of ["h-5", "h-6", "h-[26px]", "text-xs", "gap-1"]) {
      expect(el, name).not.toHaveClass(name);
    }
  });

  it.each([
    ["default", "h-5"],
    ["sm", "h-[22px]"],
    ["md", "h-6"],
    ["lg", "h-[26px]"],
    ["xl", "h-7"],
  ] as const)("a escala 20 · 22 · 24 · 26 · 28: size=%s tem uma altura só (%s), mesmo sem twMerge", (size, height) => {
    expect(
      badgeVariants({ size })
        .split(/\s+/)
        .filter((name) => /^h-/.test(name)),
    ).toEqual([height]);
    expect(
      badgeVariants({ size })
        .split(/\s+/)
        .filter((name) => /^font-(?:medium|semibold)$/.test(name)),
    ).toEqual([size === "default" ? "font-medium" : "font-semibold"]);
  });

  it("no sm o leading-[normal] vem depois do text-[11.5px]; no xl, depois do text-[13px]", () => {
    const order = (size: "sm" | "xl", text: string) => {
      const names = badgeVariants({ size }).split(/\s+/);
      return names.indexOf("leading-[normal]") > names.indexOf(text);
    };
    expect(order("sm", "text-[11.5px]")).toBe(true);
    expect(order("xl", "text-[13px]")).toBe(true);
  });

  it("className de quem usa troca a altura do sm sem somar duas", () => {
    render(
      <Badge size="sm" className="h-6">
        Era 18
      </Badge>,
    );
    const el = badge("Era 18");
    expect(el).toHaveClass("h-6");
    expect(el).not.toHaveClass("h-[22px]");
  });

  it("text-xs, gap-1 e o ícone de 12px saíram da base: moram em default e md, e o lg não depende da ordem do cn", () => {
    const base = badgeVariants({ size: "lg" }).split(/\s+/);
    expect(base).not.toContain("text-xs");
    expect(base).not.toContain("gap-1");
    expect(base).not.toContain("[&>svg]:size-3!");
    for (const size of ["sm", "xl"] as const) {
      const names = badgeVariants({ size }).split(/\s+/);
      expect(names).not.toContain("text-xs");
      expect(names).not.toContain("gap-1");
      expect(names).not.toContain("[&>svg]:size-3!");
    }
    for (const size of ["default", "md"] as const) {
      expect(badgeVariants({ size }).split(/\s+/)).toEqual(
        expect.arrayContaining(["text-xs", "gap-1", "[&>svg]:size-3!"]),
      );
    }
  });

  it("no md o leading-[normal] vem depois do text-xs; no lg, depois do text-[12.5px]", () => {
    const order = (size: "md" | "lg", text: string) => {
      const names = badgeVariants({ size }).split(/\s+/);
      return names.indexOf("leading-[normal]") > names.indexOf(text);
    };
    expect(order("md", "text-xs")).toBe(true);
    expect(order("lg", "text-[12.5px]")).toBe(true);
  });

  it("size=md usa a altura de linha normal da fonte (o texto fica centrado como no protótipo)", () => {
    render(<Badge size="md">Linha</Badge>);
    expect(badge("Linha")).toHaveClass("leading-[normal]");
  });
});

describe("Badge — variantes novas só com tokens", () => {
  it.each([
    ["warning", "bg-warning", "text-warning-foreground"],
    ["info", "bg-info", "text-info-foreground"],
    ["success", "bg-success", "text-success-foreground"],
    ["neutral", "bg-accent", "text-foreground"],
    ["on-pastel", "bg-on-pastel-secondary", "text-on-pastel"],
  ] as const)("variant=%s usa %s e %s", (variant, background, foreground) => {
    render(<Badge variant={variant}>Texto</Badge>);
    expect(badge("Texto")).toHaveClass(background, foreground);
  });

  it("variant=on-pastel é a tinta fixa sobre o fundo translúcido do cartão pastel: nenhum dark: de fundo ou de tinta, igual nos dois temas", () => {
    const names = badgeVariants({ variant: "on-pastel" }).split(/\s+/);
    expect(names).toEqual(
      expect.arrayContaining(["bg-on-pastel-secondary", "text-on-pastel"]),
    );
    expect(names).not.toContain("bg-primary");
    expect(
      names.filter((name) => /^dark:(?:hover:)?(?:bg|text)-/.test(name)),
    ).toEqual([]);
  });

  it("className de quem usa ainda vence a variante (o StaleBadge depende disso)", () => {
    render(
      <Badge variant="secondary" className="bg-warning text-warning-foreground">
        Parada
      </Badge>,
    );
    expect(badge("Parada")).toHaveClass(
      "bg-warning",
      "text-warning-foreground",
    );
    expect(badge("Parada")).not.toHaveClass("bg-secondary");
  });

  it("as variantes pastel-pending e pastel-confirmed saíram (o cartão de turno usa blocos, spec §6.4.1)", () => {
    // @ts-expect-error variante removida no pack de correção do Início
    const pending = badgeVariants({ variant: "pastel-pending" });
    // @ts-expect-error variante removida no pack de correção do Início
    const confirmed = badgeVariants({ variant: "pastel-confirmed" });
    expect(pending).not.toMatch(/pastel/);
    expect(confirmed).not.toMatch(/pastel/);
  });

  it("nenhuma variante usa hex cru nem cor crua do Tailwind", () => {
    for (const variant of [
      "warning",
      "info",
      "success",
      "neutral",
      "on-pastel",
    ] as const) {
      expect(badgeVariants({ variant })).not.toMatch(
        /#[0-9a-f]{3,8}\b|\b(?:bg|text|border)-(?:red|blue|green|yellow|pink|purple|gray|slate|zinc|neutral|stone|amber|orange|white|black)\b/i,
      );
    }
  });

  it("badgeVariants cru (sem twMerge) tem uma altura só por tamanho", () => {
    const padrao = badgeVariants({}).split(/\s+/);
    const medio = badgeVariants({ size: "md" }).split(/\s+/);
    expect(padrao.filter((name) => /^h-\d/.test(name))).toEqual(["h-5"]);
    expect(medio.filter((name) => /^h-\d/.test(name))).toEqual(["h-6"]);
    expect(
      medio.filter((name) => /^font-(?:medium|semibold)$/.test(name)),
    ).toEqual(["font-semibold"]);
    const grande = badgeVariants({ size: "lg" }).split(/\s+/);
    // `h-[26px]` não casa com /^h-\d/: o filtro do lg aceita qualquer `h-`.
    expect(grande.filter((name) => /^h-/.test(name))).toEqual(["h-[26px]"]);
    expect(
      grande.filter((name) => /^font-(?:medium|semibold)$/.test(name)),
    ).toEqual(["font-semibold"]);
  });
});

describe("Badge — hover em accent, não muted (P83)", () => {
  const VARIANTS = [
    "default",
    "secondary",
    "destructive",
    "outline",
    "ghost",
    "link",
    "warning",
    "info",
    "success",
    "neutral",
    "on-pastel",
  ] as const;

  it("outline num link: hover bg-accent", () => {
    expect(badgeVariants({ variant: "outline" }).split(/\s+/)).toContain(
      "[a]:hover:bg-accent",
    );
  });

  it("ghost: hover bg-accent; no escuro, accent/50", () => {
    expect(badgeVariants({ variant: "ghost" }).split(/\s+/)).toEqual(
      expect.arrayContaining(["hover:bg-accent", "dark:hover:bg-accent/50"]),
    );
  });

  it.each(VARIANTS)("variant=%s não usa bg-muted", (variant) => {
    expect(
      badgeVariants({ variant })
        .split(/\s+/)
        .filter((name) => /(?:^|:)bg-muted(?:\/|$)/.test(name)),
    ).toEqual([]);
  });
});
