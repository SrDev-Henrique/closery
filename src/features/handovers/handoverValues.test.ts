import { describe, expect, it } from "vitest";

import { applyChange, initialValues, sameValues } from "./handoverValues";
import type { FieldValues, ItemLine } from "./types";

const REDE: ItemLine = {
  itemId: "i-rede",
  name: "Rede de proteção",
  unit: "unidade",
  kind: "control",
  quantity: 3,
  note: "Observação A",
};
const CINTA: ItemLine = {
  itemId: "i-cinta",
  name: "Cinta azul",
  unit: "unidade",
  kind: "control",
  quantity: 0,
  note: "",
};
const STRETCH: ItemLine = {
  itemId: "i-stretch",
  name: "Stretch",
  unit: "rolo",
  kind: "stock",
  quantity: 12,
  note: "",
};

const STATE = {
  controls: [REDE, CINTA],
  stock: [STRETCH],
  occurrencesText: "Ocorrência de teste",
  nextShiftText: "Próximo turno de teste",
};

describe("initialValues", () => {
  it("junta controles e estoque, com quantidade e observação por itemId", () => {
    expect(initialValues(STATE)).toEqual({
      occurrencesText: "Ocorrência de teste",
      nextShiftText: "Próximo turno de teste",
      quantities: { "i-rede": 3, "i-cinta": 0, "i-stretch": 12 },
      notes: { "i-rede": "Observação A", "i-cinta": "", "i-stretch": "" },
    });
  });

  it("nunca começa em branco: zero fica 0 e sem observação fica vazio", () => {
    const values = initialValues({
      controls: [CINTA],
      stock: [],
      occurrencesText: "",
      nextShiftText: "",
    });
    expect(values.quantities["i-cinta"]).toBe(0);
    expect(values.notes["i-cinta"]).toBe("");
    expect(values.occurrencesText).toBe("");
    expect(values.nextShiftText).toBe("");
  });

  it("sem itens no setor devolve mapas vazios e mantém os textos", () => {
    const values = initialValues({
      controls: [],
      stock: [],
      occurrencesText: "só texto",
      nextShiftText: "",
    });
    expect(values.quantities).toEqual({});
    expect(values.notes).toEqual({});
    expect(values.occurrencesText).toBe("só texto");
  });

  it("guarda o máximo de 99.999 sem mexer no número", () => {
    const values = initialValues({
      ...STATE,
      controls: [{ ...REDE, quantity: 99_999 }],
      stock: [],
    });
    expect(values.quantities["i-rede"]).toBe(99_999);
  });
});

describe("applyChange", () => {
  const base: FieldValues = initialValues(STATE);

  it("occurrences troca só o texto de ocorrências", () => {
    const next = applyChange(base, { field: "occurrences", value: "novo" });
    expect(next.occurrencesText).toBe("novo");
    expect(next.nextShiftText).toBe(base.nextShiftText);
    expect(next.quantities).toBe(base.quantities);
  });

  it("nextShift troca só o texto do próximo turno", () => {
    const next = applyChange(base, { field: "nextShift", value: "" });
    expect(next.nextShiftText).toBe("");
    expect(next.occurrencesText).toBe(base.occurrencesText);
  });

  it("quantity troca a quantidade de um item e preserva os outros", () => {
    const next = applyChange(base, {
      field: "quantity",
      itemId: "i-cinta",
      value: 7,
    });
    expect(next.quantities).toEqual({
      "i-rede": 3,
      "i-cinta": 7,
      "i-stretch": 12,
    });
    expect(next.notes).toBe(base.notes);
  });

  it("quantity aceita 0 e o máximo de 99.999", () => {
    const zero = applyChange(base, {
      field: "quantity",
      itemId: "i-rede",
      value: 0,
    });
    expect(zero.quantities["i-rede"]).toBe(0);
    const max = applyChange(base, {
      field: "quantity",
      itemId: "i-rede",
      value: 99_999,
    });
    expect(max.quantities["i-rede"]).toBe(99_999);
  });

  it("note troca a observação de um item; vazio apaga", () => {
    const next = applyChange(base, {
      field: "note",
      itemId: "i-rede",
      value: "",
    });
    expect(next.notes["i-rede"]).toBe("");
    expect(next.notes["i-stretch"]).toBe("");
    expect(next.quantities).toBe(base.quantities);
  });

  it("não muda o objeto original (devolve um novo)", () => {
    const before = JSON.stringify(base);
    const next = applyChange(base, {
      field: "quantity",
      itemId: "i-rede",
      value: 9,
    });
    expect(next).not.toBe(base);
    expect(JSON.stringify(base)).toBe(before);
  });

  it("itemId fora do conjunto entra como chave nova, sem lançar", () => {
    const next = applyChange(base, {
      field: "note",
      itemId: "i-novo",
      value: "texto",
    });
    expect(next.notes["i-novo"]).toBe("texto");
  });
});

describe("sameValues", () => {
  it("dois conjuntos montados do mesmo estado são iguais", () => {
    expect(sameValues(initialValues(STATE), initialValues(STATE))).toBe(true);
  });

  it("muda uma quantidade, uma observação ou um texto e deixa de ser igual", () => {
    const base = initialValues(STATE);
    expect(
      sameValues(
        base,
        applyChange(base, { field: "quantity", itemId: "i-rede", value: 4 }),
      ),
    ).toBe(false);
    expect(
      sameValues(
        base,
        applyChange(base, { field: "note", itemId: "i-cinta", value: "x" }),
      ),
    ).toBe(false);
    expect(
      sameValues(base, applyChange(base, { field: "occurrences", value: "x" })),
    ).toBe(false);
    expect(
      sameValues(base, applyChange(base, { field: "nextShift", value: "x" })),
    ).toBe(false);
  });

  it("alterar e voltar ao valor de antes volta a ser igual", () => {
    const base = initialValues(STATE);
    const changed = applyChange(base, {
      field: "quantity",
      itemId: "i-rede",
      value: 99,
    });
    const back = applyChange(changed, {
      field: "quantity",
      itemId: "i-rede",
      value: 3,
    });
    expect(sameValues(base, back)).toBe(true);
  });

  it("conjuntos de itens diferentes não são iguais", () => {
    const a = initialValues(STATE);
    const b = initialValues({ ...STATE, stock: [] });
    expect(sameValues(a, b)).toBe(false);
  });
});
