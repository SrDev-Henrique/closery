import { describe, expect, it } from "vitest";

import {
  completeDescription,
  copiedMessage,
  sectorDeleteDescription,
} from "./stepCopy";

// O que muda com a situação (não o texto do handoff): o resto de `stepCopy.ts` é constante.

describe("completeDescription", () => {
  it("as situações dão textos diferentes, nenhum vazio", () => {
    const texts = [
      completeDescription(0, true),
      completeDescription(0, false),
      completeDescription(1, true),
      completeDescription(1, false),
      completeDescription(3, true),
    ];

    expect(new Set(texts).size).toBe(texts.length);
    expect(texts.every((text) => text.length > 0)).toBe(true);
  });

  it("só fala do perfil quando ele ainda está por fazer (é para onde 'Concluir' leva)", () => {
    expect(completeDescription(0, true)).toMatch(/perfil/);
    expect(completeDescription(0, false)).not.toMatch(/perfil/);
    expect(completeDescription(2, true)).toMatch(/perfil/);
    expect(completeDescription(2, false)).not.toMatch(/perfil/);
  });

  it("diz a quantidade de convites, no singular quando é 1", () => {
    expect(completeDescription(1, false)).toMatch(/^1 convite criado/);
    expect(completeDescription(3, false)).toMatch(/^3 convites criados/);
  });
});

describe("copiedMessage", () => {
  it("singular e plural, de turnos e de itens", () => {
    expect(copiedMessage(1, "turnos")).toBe("1 turno copiado.");
    expect(copiedMessage(1, "itens")).toBe("1 item copiado.");
    expect(copiedMessage(4, "turnos")).toBe("4 turnos copiados.");
    expect(copiedMessage(4, "itens")).toBe("4 itens copiados.");
  });
});

describe("sectorDeleteDescription", () => {
  const sector = (shiftCount: number, itemCount: number) => ({
    id: "s1",
    name: "Doca",
    color: "lilac" as const,
    shiftCount,
    itemCount,
  });

  it("setor vazio não cita o que sai junto", () => {
    const text = sectorDeleteDescription(sector(0, 0));

    expect(text).not.toMatch(/Doca/);
  });

  it("cita os turnos e os itens que saem junto, com o verbo no número certo", () => {
    expect(sectorDeleteDescription(sector(1, 0))).toMatch(
      /1 turno de Doca também sai/,
    );
    expect(sectorDeleteDescription(sector(2, 3))).toMatch(
      /2 turnos e 3 itens de Doca também saem/,
    );
  });
});
