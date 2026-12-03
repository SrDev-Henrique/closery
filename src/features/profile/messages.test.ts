import { describe, expect, it } from "vitest";

import {
  AVATAR_INVALID_MESSAGE,
  AVATAR_RACE_MESSAGE,
  AVATAR_TAKEN_MESSAGE,
  PROFILE_NAME_REQUIRED_MESSAGE,
  PROFILE_NAME_TOO_LONG_MESSAGE,
} from "./messages";
import { PROFILE_NAME_MAX_LENGTH } from "./schemas";

describe("mensagens do perfil", () => {
  it("o texto do limite de nome cita o mesmo número do schema", () => {
    expect(PROFILE_NAME_TOO_LONG_MESSAGE).toContain(
      String(PROFILE_NAME_MAX_LENGTH),
    );
  });

  it("os textos são os do handoff, em pt-BR", () => {
    expect(PROFILE_NAME_REQUIRED_MESSAGE).toBe("Informe seu nome.");
    expect(PROFILE_NAME_TOO_LONG_MESSAGE).toBe(
      "O nome pode ter no máximo 40 caracteres.",
    );
    expect(AVATAR_TAKEN_MESSAGE).toBe(
      "Esse rosto já é de outra pessoa com esse fundo. Escolha outro fundo.",
    );
    expect(AVATAR_RACE_MESSAGE).toBe(
      "Alguém acabou de salvar esse mesmo rosto com esse fundo. Escolha outro fundo e tente de novo.",
    );
  });

  it("nenhuma mensagem fica vazia nem sai em inglês", () => {
    for (const message of [
      PROFILE_NAME_REQUIRED_MESSAGE,
      PROFILE_NAME_TOO_LONG_MESSAGE,
      AVATAR_INVALID_MESSAGE,
      AVATAR_TAKEN_MESSAGE,
      AVATAR_RACE_MESSAGE,
    ]) {
      expect(message.length).toBeGreaterThan(0);
      expect(message).not.toMatch(/required|invalid|expected/i);
    }
  });

  it("a mensagem de corrida é diferente da de pré-checagem (a tela distingue)", () => {
    expect(AVATAR_RACE_MESSAGE).not.toBe(AVATAR_TAKEN_MESSAGE);
  });
});
