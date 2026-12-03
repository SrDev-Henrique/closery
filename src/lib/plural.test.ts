import { describe, expect, it } from "vitest";

import { joinNames, pluralize } from "@/lib/plural";

describe("pluralize", () => {
  it("usa o singular só para 1", () => {
    expect(pluralize(1, "pessoa", "pessoas")).toBe("1 pessoa");
  });

  it("usa o plural para 0, 2 e números grandes", () => {
    expect(pluralize(0, "pessoa", "pessoas")).toBe("0 pessoas");
    expect(pluralize(2, "pessoa", "pessoas")).toBe("2 pessoas");
    expect(pluralize(1000, "pessoa", "pessoas")).toBe("1000 pessoas");
  });

  it("aceita expressões com mais de uma palavra", () => {
    expect(pluralize(1, "convite pendente", "convites pendentes")).toBe(
      "1 convite pendente",
    );
    expect(pluralize(3, "convite pendente", "convites pendentes")).toBe(
      "3 convites pendentes",
    );
  });
});

describe("joinNames", () => {
  it("um nome fica como está; dois levam o e; três ou mais usam vírgula e o último com e", () => {
    expect(joinNames(["ULD"])).toBe("ULD");
    expect(joinNames(["ULD", "Carga"])).toBe("ULD e Carga");
    expect(joinNames(["ULD", "Carga", "Doca"])).toBe("ULD, Carga e Doca");
    expect(joinNames(["A", "B", "C", "D"])).toBe("A, B, C e D");
  });

  it('lista vazia devolve texto vazio, nunca "undefined"', () => {
    expect(joinNames([])).toBe("");
  });

  it("não mexe nos nomes (acento, caixa e o próprio e)", () => {
    expect(joinNames(["Câmara fria", "Peças e Partes"])).toBe(
      "Câmara fria e Peças e Partes",
    );
  });
});
