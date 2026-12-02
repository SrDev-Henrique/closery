import { describe, expect, it } from "vitest";

import {
  changedFrom,
  changesTitle,
  type HandoverChangeRow,
  handoverChanges,
} from "./handoverChanges";
import type { FieldValues, ItemLine } from "./types";

const REDE: ItemLine = {
  itemId: "i-rede",
  name: "Rede de proteção",
  unit: "unidade",
  kind: "control",
  quantity: 18,
  note: "",
};
const CINTA: ItemLine = {
  itemId: "i-cinta",
  name: "Cinta azul",
  unit: "unidade",
  kind: "control",
  quantity: 0,
  note: "Uma com defeito",
};
const STRETCH: ItemLine = {
  itemId: "i-stretch",
  name: "Stretch",
  unit: "rolo",
  kind: "stock",
  quantity: 15,
  note: "",
};
const ITEMS = [REDE, CINTA, STRETCH];

const ORIGINAL: FieldValues = {
  occurrencesText: "Rampa parada.",
  nextShiftText: "Conferir as capas da posição 6.",
  quantities: { "i-rede": 18, "i-cinta": 0, "i-stretch": 15 },
  notes: { "i-rede": "", "i-cinta": "Uma com defeito", "i-stretch": "" },
};

function changed(patch: Partial<FieldValues>): FieldValues {
  return { ...ORIGINAL, ...patch };
}

describe("handoverChanges", () => {
  it("sem nenhuma diferença: nenhuma linha", () => {
    expect(handoverChanges(ORIGINAL, ORIGINAL, ITEMS)).toEqual([]);
  });

  it("quantidade: uma linha 'antes → depois' com o nome do item", () => {
    const current = changed({
      quantities: { ...ORIGINAL.quantities, "i-rede": 20 },
    });
    expect(handoverChanges(ORIGINAL, current, ITEMS)).toEqual<
      HandoverChangeRow[]
    >([
      { key: "quantity:i-rede", label: "Rede de proteção", detail: "18 → 20" },
    ]);
  });

  it("só a observação: uma linha 'observação' (o servidor registra, PD-E8)", () => {
    const current = changed({
      notes: { ...ORIGINAL.notes, "i-rede": "Rasgada" },
    });
    expect(handoverChanges(ORIGINAL, current, ITEMS)).toEqual<
      HandoverChangeRow[]
    >([
      { key: "note:i-rede", label: "Rede de proteção", detail: "observação" },
    ]);
  });

  it("quantidade e observação do mesmo item: duas linhas com chaves diferentes", () => {
    const current = changed({
      quantities: { ...ORIGINAL.quantities, "i-rede": 19 },
      notes: { ...ORIGINAL.notes, "i-rede": "Rasgada" },
    });
    const rows = handoverChanges(ORIGINAL, current, ITEMS);
    expect(rows.map((row) => row.key)).toEqual([
      "quantity:i-rede",
      "note:i-rede",
    ]);
    expect(new Set(rows.map((row) => row.key)).size).toBe(2);
  });

  it("texto das ocorrências e do próximo turno entram como 'texto', depois dos itens", () => {
    const current = changed({
      occurrencesText: "Rampa parada por 40 minutos por causa do vento.",
      nextShiftText: "",
      quantities: { ...ORIGINAL.quantities, "i-stretch": 14 },
    });
    expect(handoverChanges(ORIGINAL, current, ITEMS)).toEqual<
      HandoverChangeRow[]
    >([
      { key: "quantity:i-stretch", label: "Stretch", detail: "15 → 14" },
      { key: "occurrences", label: "Ocorrências do turno", detail: "texto" },
      { key: "nextShift", label: "Fica para o próximo turno", detail: "texto" },
    ]);
  });

  it("voltar ao original tira a linha", () => {
    const edited = changed({
      quantities: { ...ORIGINAL.quantities, "i-rede": 20 },
    });
    expect(handoverChanges(ORIGINAL, edited, ITEMS)).toHaveLength(1);
    expect(handoverChanges(ORIGINAL, ORIGINAL, ITEMS)).toHaveLength(0);
  });

  it("segue a ordem dos itens recebidos, não a das chaves", () => {
    const current = changed({
      quantities: { "i-rede": 1, "i-cinta": 2, "i-stretch": 3 },
    });
    const rows = handoverChanges(ORIGINAL, current, [STRETCH, REDE, CINTA]);
    expect(rows.map((row) => row.label)).toEqual([
      "Stretch",
      "Rede de proteção",
      "Cinta azul",
    ]);
  });

  describe("a mesma normalização do servidor (PD-E8)", () => {
    it("observação com espaço duplicado, de borda ou só espaços não é alteração", () => {
      const current = changed({
        notes: {
          ...ORIGINAL.notes,
          "i-cinta": "  Uma   com\ndefeito ",
          "i-rede": "   ",
        },
      });
      expect(handoverChanges(ORIGINAL, current, ITEMS)).toEqual([]);
    });

    it("observação ausente no mapa é o mesmo que vazia", () => {
      const current = changed({ notes: { "i-cinta": "Uma com defeito" } });
      expect(handoverChanges(ORIGINAL, current, ITEMS)).toEqual([]);
    });

    it("quebra de linha CRLF nos textos livres é a mesma LF", () => {
      const original = changed({ occurrencesText: "linha 1\nlinha 2" });
      const current = changed({ occurrencesText: "linha 1\r\nlinha 2" });
      expect(handoverChanges(original, current, ITEMS)).toEqual([]);
    });

    it("espaço de borda no texto livre CONTA: o servidor o grava (sem trim)", () => {
      const current = changed({ occurrencesText: "Rampa parada. " });
      expect(handoverChanges(ORIGINAL, current, ITEMS)).toEqual<
        HandoverChangeRow[]
      >([
        { key: "occurrences", label: "Ocorrências do turno", detail: "texto" },
      ]);
    });

    it("quantidade ausente no mapa é 0", () => {
      const current = changed({
        quantities: { "i-rede": 18, "i-stretch": 15 },
      });
      expect(handoverChanges(ORIGINAL, current, ITEMS)).toEqual([]);
    });
  });

  describe("limites", () => {
    it("sem itens: só os textos entram", () => {
      const current = changed({ nextShiftText: "Outro" });
      expect(handoverChanges(ORIGINAL, current, [])).toEqual<
        HandoverChangeRow[]
      >([
        {
          key: "nextShift",
          label: "Fica para o próximo turno",
          detail: "texto",
        },
      ]);
    });

    it("quantidade máxima e zero aparecem formatadas em pt-BR", () => {
      const original = changed({
        quantities: { ...ORIGINAL.quantities, "i-rede": 0 },
      });
      const current = changed({
        quantities: { ...ORIGINAL.quantities, "i-rede": 99999 },
      });
      expect(handoverChanges(original, current, ITEMS)[0]?.detail).toBe(
        "0 → 99.999",
      );
    });

    it("valor de item que não está na lista é ignorado", () => {
      const current = changed({
        quantities: { ...ORIGINAL.quantities, "i-fantasma": 7 },
      });
      expect(handoverChanges(ORIGINAL, current, ITEMS)).toEqual([]);
    });
  });
});

describe("changedFrom (o selo 'Era X')", () => {
  it("quantidade diferente: o valor de antes", () => {
    const current = changed({
      quantities: { ...ORIGINAL.quantities, "i-rede": 20 },
    });
    expect(changedFrom(ORIGINAL, current, "i-rede")).toBe("18");
  });

  it("valor de antes em pt-BR", () => {
    const original = changed({
      quantities: { ...ORIGINAL.quantities, "i-rede": 1234 },
    });
    expect(changedFrom(original, ORIGINAL, "i-rede")).toBe("1.234");
  });

  it("antes zero: 'Era 0'", () => {
    const current = changed({
      quantities: { ...ORIGINAL.quantities, "i-cinta": 3 },
    });
    expect(changedFrom(ORIGINAL, current, "i-cinta")).toBe("0");
  });

  it("só a observação mudou: 'outra obs.'", () => {
    const current = changed({
      notes: { ...ORIGINAL.notes, "i-rede": "Rasgada" },
    });
    expect(changedFrom(ORIGINAL, current, "i-rede")).toBe("outra obs.");
  });

  it("quantidade e observação mudaram: vale a quantidade", () => {
    const current = changed({
      quantities: { ...ORIGINAL.quantities, "i-rede": 19 },
      notes: { ...ORIGINAL.notes, "i-rede": "Rasgada" },
    });
    expect(changedFrom(ORIGINAL, current, "i-rede")).toBe("18");
  });

  it("igual ao original, ou só espaço na observação: nenhum selo", () => {
    const current = changed({
      notes: {
        ...ORIGINAL.notes,
        "i-rede": "   ",
        "i-cinta": "Uma  com defeito",
      },
    });
    expect(changedFrom(ORIGINAL, ORIGINAL, "i-rede")).toBeNull();
    expect(changedFrom(ORIGINAL, current, "i-rede")).toBeNull();
    expect(changedFrom(ORIGINAL, current, "i-cinta")).toBeNull();
  });

  it("item que não existe nos valores: nenhum selo", () => {
    expect(changedFrom(ORIGINAL, ORIGINAL, "i-fantasma")).toBeNull();
  });
});

describe("changesTitle", () => {
  it.each([
    [0, "Nenhuma alteração ainda"],
    [1, "1 campo alterado"],
    [2, "2 campos alterados"],
    [12, "12 campos alterados"],
  ])("%i → %s", (count, title) => {
    expect(changesTitle(count)).toBe(title);
  });

  it("contagem negativa não quebra: cai em 'Nenhuma alteração ainda'", () => {
    expect(changesTitle(-1)).toBe("Nenhuma alteração ainda");
  });
});
