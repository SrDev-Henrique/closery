import { describe, expect, it } from "vitest";
import { inviteSentence, inviteSentenceParts } from "./inviteSentence";

describe("inviteSentenceParts", () => {
  it("operador com setor: texto antes, o setor e o texto depois", () => {
    expect(
      inviteSentenceParts({
        role: "operator",
        sectorName: "ULD",
        inviterName: "Marta Teste",
      }),
    ).toEqual({
      before: "Marta Teste te convidou para o setor",
      sector: "ULD",
      after: "como Operador.",
    });
  });

  it("sem convidante, o sujeito é 'Você foi convidado'", () => {
    expect(
      inviteSentenceParts({
        role: "operator",
        sectorName: "ULD",
        inviterName: null,
      }),
    ).toEqual({
      before: "Você foi convidado para o setor",
      sector: "ULD",
      after: "como Operador.",
    });
  });

  it("administrador não tem setor: a frase inteira fica em before", () => {
    expect(
      inviteSentenceParts({
        role: "admin",
        sectorName: "ULD",
        inviterName: "Ana",
      }),
    ).toEqual({
      before: "Ana te convidou como Administrador.",
      sector: null,
      after: "",
    });
  });

  it("operador sem nome de setor não inventa um setor", () => {
    expect(
      inviteSentenceParts({
        role: "operator",
        sectorName: null,
        inviterName: "Ana",
      }),
    ).toEqual({
      before: "Ana te convidou como Operador.",
      sector: null,
      after: "",
    });
  });
});

describe("inviteSentence", () => {
  it("operador convidado por alguém: setor e papel", () => {
    expect(
      inviteSentence({
        role: "operator",
        sectorName: "ULD",
        inviterName: "Marta Teste",
      }),
    ).toBe("Marta Teste te convidou para o setor ULD como Operador.");
  });

  it("administrador convidado por alguém: sem setor", () => {
    expect(
      inviteSentence({
        role: "admin",
        sectorName: null,
        inviterName: "Marta Teste",
      }),
    ).toBe("Marta Teste te convidou como Administrador.");
  });

  it("administrador criado pelo script (sem convidante)", () => {
    expect(
      inviteSentence({ role: "admin", sectorName: null, inviterName: null }),
    ).toBe("Você foi convidado como Administrador.");
  });

  it("operador criado pelo script (sem convidante) mantém o setor", () => {
    expect(
      inviteSentence({
        role: "operator",
        sectorName: "ULD",
        inviterName: null,
      }),
    ).toBe("Você foi convidado para o setor ULD como Operador.");
  });

  it("administrador ignora o setor, mesmo que exista", () => {
    expect(
      inviteSentence({ role: "admin", sectorName: "ULD", inviterName: "Ana" }),
    ).toBe("Ana te convidou como Administrador.");
  });

  it("operador sem nome de setor não inventa um setor", () => {
    expect(
      inviteSentence({
        role: "operator",
        sectorName: null,
        inviterName: "Ana",
      }),
    ).toBe("Ana te convidou como Operador.");
  });

  it("preserva nomes com acento e emoji sem alterar", () => {
    expect(
      inviteSentence({
        role: "operator",
        sectorName: "Armazém Ç",
        inviterName: "José 🚀",
      }),
    ).toBe("José 🚀 te convidou para o setor Armazém Ç como Operador.");
  });
});
