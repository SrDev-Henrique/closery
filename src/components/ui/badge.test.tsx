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

  it("text-xs, gap-1 e o ícone de 12px saíram da base: moram em default e md, e o lg não depende da ordem do cn", () => {
    const base = badgeVariants({ size: "lg" }).split(/\s+/);
    expect(base).not.toContain("text-xs");
    expect(base).not.toContain("gap-1");
    expect(base).not.toContain("[&>svg]:size-3!");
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
  ] as const)("variant=%s usa %s e %s", (variant, background, foreground) => {
    render(<Badge variant={variant}>Texto</Badge>);
    expect(badge("Texto")).toHaveClass(background, foreground);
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
    for (const variant of ["warning", "info", "success", "neutral"] as const) {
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
