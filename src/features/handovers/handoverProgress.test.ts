import { describe, expect, it } from "vitest";

import {
  filledCount,
  handoverProgress,
  hasValue,
  sectionCountLabel,
} from "./handoverProgress";
import { applyChange, initialValues } from "./handoverValues";
import type { FieldValues, ItemLine } from "./types";

function line(itemId: string, kind: ItemLine["kind"] = "control"): ItemLine {
  return {
    itemId,
    name: `Item ${itemId}`,
    unit: "unidade",
    kind,
    quantity: 0,
    note: "",
  };
}

const CONTROLS = [line("c1"), line("c2")];
const STOCK = [line("s1", "stock")];

function values(overrides: Partial<FieldValues> = {}): FieldValues {
  return {
    ...initialValues({
      controls: CONTROLS,
      stock: STOCK,
      occurrencesText: "",
      nextShiftText: "",
    }),
    ...overrides,
  };
}

describe("hasValue", () => {
  it("zero sem observação não tem valor", () => {
    expect(hasValue(0, "")).toBe(false);
  });

  it("quantidade maior que zero tem valor", () => {
    expect(hasValue(1, "")).toBe(true);
    expect(hasValue(99_999, "")).toBe(true);
  });

  it("observação com texto tem valor, mesmo com quantidade zero", () => {
    expect(hasValue(0, "Observação A")).toBe(true);
  });

  it("observação só com espaços, tabs ou quebras de linha não tem valor (PD-E7)", () => {
    expect(hasValue(0, " ")).toBe(false);
    expect(hasValue(0, "   ")).toBe(false);
    expect(hasValue(0, "\n\t ")).toBe(false);
  });

  it("a observação com texto cercado de espaços tem valor", () => {
    expect(hasValue(0, "  Observação A  ")).toBe(true);
  });

  it("quantidade positiva tem valor mesmo com observação só de espaços", () => {
    expect(hasValue(2, "   ")).toBe(true);
  });
});

describe("filledCount", () => {
  it("conta os itens com quantidade ou observação", () => {
    const current = applyChange(
      applyChange(values(), { field: "quantity", itemId: "c1", value: 3 }),
      { field: "note", itemId: "c2", value: "Observação A" },
    );
    expect(filledCount(CONTROLS, current)).toBe(2);
  });

  it("lista vazia conta 0", () => {
    expect(filledCount([], values())).toBe(0);
  });

  it("item que não está nos mapas conta como 0 sem observação", () => {
    expect(filledCount([line("fantasma")], values())).toBe(0);
  });

  it("tudo em zero e sem observação conta 0", () => {
    expect(filledCount(CONTROLS, values())).toBe(0);
  });

  it("observação só com espaços não conta", () => {
    const current = applyChange(values(), {
      field: "note",
      itemId: "c1",
      value: "   ",
    });
    expect(filledCount(CONTROLS, current)).toBe(0);
  });
});

describe("sectionCountLabel", () => {
  it("escreve 'N de M com valor'", () => {
    expect(sectionCountLabel(2, 3)).toBe("2 de 3 com valor");
    expect(sectionCountLabel(0, 3)).toBe("0 de 3 com valor");
    expect(sectionCountLabel(1, 1)).toBe("1 de 1 com valor");
  });

  it("seção sem itens fica '0 de 0 com valor'", () => {
    expect(sectionCountLabel(0, 0)).toBe("0 de 0 com valor");
  });
});

describe("handoverProgress", () => {
  it("devolve as quatro linhas, na ordem do rail", () => {
    const rows = handoverProgress(
      { controls: CONTROLS, stock: STOCK },
      values(),
    );
    expect(rows.map((row) => row.key)).toEqual([
      "controls",
      "stock",
      "occurrences",
      "nextShift",
    ]);
    expect(rows.map((row) => row.label)).toEqual([
      "Controles",
      "Estoque",
      "Ocorrências",
      "Próximo turno",
    ]);
  });

  it("tudo vazio: contagens '0 de M', textos 'Vazio' e nenhuma linha feita", () => {
    const rows = handoverProgress(
      { controls: CONTROLS, stock: STOCK },
      values(),
    );
    expect(rows.map((row) => row.value)).toEqual([
      "0 de 2",
      "0 de 1",
      "Vazio",
      "Vazio",
    ]);
    expect(rows.map((row) => row.done)).toEqual([false, false, false, false]);
  });

  it("com um item preenchido a linha fica feita com N ≥ 1 (nunca exige N = M)", () => {
    const current = applyChange(values(), {
      field: "quantity",
      itemId: "c1",
      value: 5,
    });
    const [controls, stock] = handoverProgress(
      { controls: CONTROLS, stock: STOCK },
      current,
    );
    expect(controls).toMatchObject({ value: "1 de 2", done: true });
    expect(stock).toMatchObject({ value: "0 de 1", done: false });
  });

  it("os textos viram 'Preenchido' quando têm algo além de espaços", () => {
    const current = values({
      occurrencesText: "Ocorrência de teste",
      nextShiftText: "Próximo turno de teste",
    });
    const rows = handoverProgress(
      { controls: CONTROLS, stock: STOCK },
      current,
    );
    expect(rows[2]).toMatchObject({ value: "Preenchido", done: true });
    expect(rows[3]).toMatchObject({ value: "Preenchido", done: true });
  });

  it("texto só de espaços continua 'Vazio'", () => {
    const current = values({ occurrencesText: "   ", nextShiftText: "\n\t" });
    const rows = handoverProgress(
      { controls: CONTROLS, stock: STOCK },
      current,
    );
    expect(rows[2]).toMatchObject({ value: "Vazio", done: false });
    expect(rows[3]).toMatchObject({ value: "Vazio", done: false });
  });

  it("observação só com espaços deixa a linha em '0 de M' e não feita", () => {
    const current = applyChange(values(), {
      field: "note",
      itemId: "c1",
      value: "  ",
    });
    const [controls] = handoverProgress(
      { controls: CONTROLS, stock: STOCK },
      current,
    );
    expect(controls).toMatchObject({ value: "0 de 2", done: false });
  });

  it("setor sem itens: '0 de 0' e linha não feita", () => {
    const rows = handoverProgress(
      { controls: [], stock: [] },
      values({ quantities: {}, notes: {} }),
    );
    expect(rows[0]).toMatchObject({ value: "0 de 0", done: false });
    expect(rows[1]).toMatchObject({ value: "0 de 0", done: false });
  });
});
