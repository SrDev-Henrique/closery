import { describe, expect, it } from "vitest";

import { REQUEST_STATUS_STYLE } from "./statusStyle";

// O realce da coluna sob o arrasto (spec §6.4, T10): o fundo na cor do status e o contorno `inset 0 0 0 2px`
// na tinta dele (o contorno também carrega o sentido quando o fundo some: a Solicitada é `accent`, igual ao
// `--column` no tema claro). Só reage a `data-drop=over`, que o `useBoardDrag` grava na coluna válida.
describe("statusStyle: dropClass", () => {
  it.each([
    ["requested", "bg-accent", "--foreground"],
    ["in_transit", "bg-info", "--info-foreground"],
    ["delivered", "bg-success", "--success-foreground"],
  ] as const)("%s: fundo na cor do status e contorno de 2px na tinta dele", (status, background, ink) => {
    const classes = REQUEST_STATUS_STYLE[status].dropClass.split(" ");

    expect(classes).toContain(`data-[drop=over]:${background}`);
    expect(classes).toContain(
      `data-[drop=over]:shadow-[inset_0_0_0_2px_var(${ink})]`,
    );
  });

  it("todo status tem a classe e só com a variante data-drop=over (nunca solta)", () => {
    for (const style of Object.values(REQUEST_STATUS_STYLE)) {
      expect(style.dropClass.length).toBeGreaterThan(0);
      for (const klass of style.dropClass.split(" ")) {
        expect(klass.startsWith("data-[drop=over]:")).toBe(true);
      }
    }
  });

  it("nenhuma cor crua: o tema claro e o escuro vêm dos tokens", () => {
    for (const style of Object.values(REQUEST_STATUS_STYLE)) {
      expect(style.dropClass).not.toMatch(/#[0-9a-f]{3,8}|rgba?\(|hsla?\(/i);
    }
  });
});
