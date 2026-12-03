import { describe, expect, it } from "vitest";

import { INVITE_TTL_MS } from "@/features/invites/inviteState";

import {
  completeDescription,
  copiedMessage,
  INVITE_DAYS,
  INVITE_NOTE,
  REVIEW_CONFIRM_BUSY_LABEL,
  REVIEW_CONFIRM_LABEL,
  REVIEW_PENDING_TITLE,
  STEP_DESCRIPTIONS,
  STEP_SUBTITLES,
  sectorDeleteDescription,
} from "./stepCopy";

// O que muda com a situação (não o texto do handoff): o resto de `stepCopy.ts` é constante.

describe("completeDescription", () => {
  it("as situações dão textos diferentes, nenhum vazio", () => {
    const texts = [
      completeDescription(0, true, 0),
      completeDescription(0, false, 0),
      completeDescription(1, true, 0),
      completeDescription(1, false, 0),
      completeDescription(3, true, 0),
      completeDescription(3, true, 2),
    ];

    expect(new Set(texts).size).toBe(texts.length);
    expect(texts.every((text) => text.length > 0)).toBe(true);
  });

  it("só fala do perfil quando ele ainda está por fazer (é para onde 'Concluir' leva)", () => {
    expect(completeDescription(0, true, 0)).toMatch(/perfil/);
    expect(completeDescription(0, false, 0)).not.toMatch(/perfil/);
    expect(completeDescription(2, true, 0)).toMatch(/perfil/);
    expect(completeDescription(2, false, 0)).not.toMatch(/perfil/);
  });

  it("diz a quantidade de convites, no singular quando é 1", () => {
    expect(completeDescription(1, false, 0)).toMatch(/^1 convite criado/);
    expect(completeDescription(3, false, 0)).toMatch(/^3 convites criados/);
  });

  it("avisa dos convites sem link copiado: no singular e no plural, e só quando existe algum", () => {
    expect(completeDescription(3, false, 0)).not.toMatch(/copiado/);
    expect(completeDescription(3, false, 1)).toMatch(
      /1 convite ainda não teve o link copiado.*cancelar e criar de novo.*Equipe/,
    );
    expect(completeDescription(3, false, 2)).toMatch(
      /2 convites ainda não tiveram o link copiado/,
    );
  });

  it("sem convite nenhum não há link a perder: o aviso não entra", () => {
    expect(completeDescription(0, false, 0)).not.toMatch(/copiado/);
  });

  it("o aviso vem antes da frase do perfil, que segue sendo a última", () => {
    expect(completeDescription(2, true, 1)).toMatch(
      /link copiado.*Em seguida, você configura seu perfil.$/,
    );
  });
});

describe("INVITE_NOTE", () => {
  it("diz os dias da regra do servidor (INVITE_TTL_MS), nunca um número escrito à mão", () => {
    const days = INVITE_TTL_MS / (24 * 60 * 60 * 1000);

    expect(INVITE_DAYS).toBe(days);
    expect(INVITE_NOTE).toContain(`Cada link vale ${days} dias`);
    expect(INVITE_NOTE).not.toMatch(/horas/);
  });
});

describe("a Revisão não promete um 'salvar' que não existe", () => {
  it("nenhum texto da Revisão fala em salvar: cada etapa já gravou direto e só o Concluir libera o app", () => {
    const texts = [
      REVIEW_CONFIRM_LABEL,
      REVIEW_CONFIRM_BUSY_LABEL,
      REVIEW_PENDING_TITLE,
      STEP_DESCRIPTIONS.revisao,
      STEP_SUBTITLES.revisao,
    ];

    for (const text of texts) expect(text).not.toMatch(/salv/i);
    expect(REVIEW_CONFIRM_LABEL).toBe("Confirmar e continuar");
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
