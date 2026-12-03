import { describe, expect, it } from "vitest";

import {
  copySourceEmptyMessage,
  copyTargetNotEmptyMessage,
  inUseMessage,
  SAME_SECTOR_MESSAGE,
  SETUP_COMPLETED_MESSAGE,
  type StructureEntity,
} from "./messages";

describe("as mensagens da configuração inicial", () => {
  it("o texto fixo está em português, com acento, e manda para a Administração", () => {
    expect(SETUP_COMPLETED_MESSAGE).toBe(
      "A configuração inicial já foi concluída. Para mexer no que já está salvo, use Administração.",
    );
    expect(SAME_SECTOR_MESSAGE).toBe("Escolha outro setor para copiar.");
  });

  it("cada entidade tem a sua mensagem de 'em uso', diferente das outras", () => {
    const entities: StructureEntity[] = ["setor", "turno", "item", "destino"];
    const messages = entities.map((entity) => inUseMessage(entity));

    expect(new Set(messages).size).toBe(4);
    for (const [index, message] of messages.entries()) {
      expect(message, entities[index]).toMatch(/não pode ser excluíd[oa]\.$/);
    }
    expect(inUseMessage("setor")).toBe(
      "Este setor já tem pessoas, passagens ou solicitações ligadas a ele e não pode ser excluído.",
    );
  });

  it("destino da cópia que já tem registros: com o nome do setor e o plural certo", () => {
    expect(copyTargetNotEmptyMessage("turnos", "Carga")).toBe(
      "Carga já tem turnos. A cópia só vale para um setor sem turnos.",
    );
    expect(copyTargetNotEmptyMessage("itens", "Câmara fria 🧊")).toBe(
      "Câmara fria 🧊 já tem itens. A cópia só vale para um setor sem itens.",
    );
  });

  it("origem da cópia sem o que copiar", () => {
    expect(copySourceEmptyMessage("turnos", "ULD")).toBe(
      "ULD não tem turnos para copiar.",
    );
    expect(copySourceEmptyMessage("itens", "ULD")).toBe(
      "ULD não tem itens para copiar.",
    );
  });
});
