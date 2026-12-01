import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// O rail e a barra do RailLayout são `sticky`. `position: sticky` não gruda se QUALQUER ancestral tem
// `overflow` diferente de `visible` (hidden, auto, scroll, clip). Os ancestrais do conteúdo são o <html>,
// o <body>, o wrapper do SidebarProvider, o SidebarInset e os dois contêineres do layout do app: esta
// guarda lê as classes deles e falha se alguém puser `overflow-*`, antes de o E2E descobrir tarde.

const OVERFLOW = /\boverflow(?:-[xy])?-(?:hidden|auto|scroll|clip)\b/;

function read(path: string): string {
  return readFileSync(path, "utf8");
}

describe("ancestrais do conteúdo (sticky do RailLayout)", () => {
  it("o layout do app (SidebarInset e os dois contêineres) não tem overflow", () => {
    expect(read("src/app/(app)/layout.tsx")).not.toMatch(OVERFLOW);
  });

  it("o layout raiz (<html> e <body>) não tem overflow", () => {
    expect(read("src/app/layout.tsx")).not.toMatch(OVERFLOW);
  });

  it("o wrapper do SidebarProvider e o SidebarInset não têm overflow", () => {
    const sidebar = read("src/components/ui/sidebar.tsx");
    const wrapper = sidebar.match(/"group\/sidebar-wrapper[^"]*"/)?.[0];
    const inset = sidebar.match(/function SidebarInset[\s\S]*?\n}\n/)?.[0];

    expect(wrapper, "wrapper do SidebarProvider não encontrado").toBeDefined();
    expect(inset, "SidebarInset não encontrado").toBeDefined();
    expect(wrapper).not.toMatch(OVERFLOW);
    expect(inset).not.toMatch(OVERFLOW);
  });

  it("o CSS global não põe overflow em html nem em body", () => {
    const css = read("src/app/globals.css");
    const rules = [...css.matchAll(/(?:^|\n)\s*(html|body)\s*\{[^}]*\}/g)].map(
      (match) => match[0],
    );

    for (const rule of rules) {
      expect(rule).not.toMatch(
        /overflow(?:-[xy])?\s*:\s*(?:hidden|auto|scroll|clip)/,
      );
    }
  });

  it("a própria guarda enxerga um overflow (a regex não é vazia)", () => {
    expect(OVERFLOW.test('className="flex overflow-hidden"')).toBe(true);
    expect(OVERFLOW.test('className="overflow-x-auto"')).toBe(true);
    expect(OVERFLOW.test('className="overflow-visible"')).toBe(false);
  });
});
