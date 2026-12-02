import { describe, expect, it } from "vitest";

import { viewNote } from "./viewNote";

describe("viewNote", () => {
  it("Quadro: o convite ao arrasto, com ou sem a janela de 30 dias", () => {
    expect(viewNote("board", true)).toBe(
      "Arraste um cartão para outra coluna para mudar o status",
    );
    expect(viewNote("board", false)).toBe(
      "Arraste um cartão para outra coluna para mudar o status",
    );
  });

  it("Lista: a janela das encerradas só quando ela vale; com período ou entrega escolhidos, sem nota", () => {
    expect(viewNote("list", true)).toBe(
      "Abertas + encerradas nos últimos 30 dias",
    );
    expect(viewNote("list", false)).toBeNull();
  });

  it("Tabela: a ordem, independente da janela", () => {
    expect(viewNote("table", true)).toBe(
      "Todas as datas, da mais recente à mais antiga",
    );
    expect(viewNote("table", false)).toBe(
      "Todas as datas, da mais recente à mais antiga",
    );
  });
});
