import { describe, expect, it } from "vitest";
import { INVALID_INPUT_MESSAGE } from "@/features/admin/result";
import { firstFieldErrors } from "@/features/admin/schemas";

import {
  revokeOtherSessionsSchema,
  revokeSessionSchema,
  SESSION_ID_MAX_LENGTH,
} from "./schemas";

function refusal(input: unknown) {
  const parsed = revokeSessionSchema.safeParse(input);
  if (parsed.success) throw new Error("a entrada deveria ser recusada");
  return parsed.error;
}

describe("revokeSessionSchema: o que passa", () => {
  it("um id de sessão (o do Better Auth tem 32 caracteres)", () => {
    expect(
      revokeSessionSchema.parse({
        sessionId: "a1b2c3d4e5f60718293a4b5c6d7e8f90",
      }),
    ).toEqual({ sessionId: "a1b2c3d4e5f60718293a4b5c6d7e8f90" });
  });

  it("apara os espaços das pontas", () => {
    expect(revokeSessionSchema.parse({ sessionId: "  abc  " })).toEqual({
      sessionId: "abc",
    });
  });

  it("o limite: 128 caracteres passam", () => {
    const edge = "a".repeat(SESSION_ID_MAX_LENGTH);
    expect(revokeSessionSchema.parse({ sessionId: edge }).sessionId).toBe(edge);
  });

  it("descarta campos a mais (a entrada nunca leva o id da pessoa nem o token)", () => {
    const parsed = revokeSessionSchema.parse({
      sessionId: "abc",
      userId: "outra-pessoa",
      token: "segredo",
    });
    expect(parsed).toEqual({ sessionId: "abc" });
  });
});

describe("revokeSessionSchema: o que é recusado", () => {
  it.each([
    ["vazio", { sessionId: "" }],
    ["só espaços", { sessionId: "   \t " }],
    ["129 caracteres", { sessionId: "a".repeat(SESSION_ID_MAX_LENGTH + 1) }],
    ["10 000 caracteres", { sessionId: "a".repeat(10_000) }],
    ["número", { sessionId: 42 }],
    ["booleano", { sessionId: true }],
    ["objeto no lugar do texto", { sessionId: { id: "abc" } }],
    ["lista no lugar do texto", { sessionId: ["abc"] }],
    ["nulo no campo", { sessionId: null }],
    ["objeto sem o campo", {}],
    ["objeto com outro nome de campo", { id: "abc" }],
  ])("%s", (_name, input) => {
    const error = refusal(input);
    // Sempre a mensagem em português do projeto, nunca o texto padrão (em inglês) do Zod.
    expect(error.issues[0]?.message).toBe(INVALID_INPUT_MESSAGE);
    expect(firstFieldErrors(error)).toEqual({
      sessionId: INVALID_INPUT_MESSAGE,
    });
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["texto", "abc"],
    ["número", 7],
    ["lista", ["abc"]],
  ])("a entrada que nem é objeto (%s) é recusada", (_name, input) => {
    expect(revokeSessionSchema.safeParse(input).success).toBe(false);
  });
});

describe("revokeOtherSessionsSchema", () => {
  it("aceita o objeto vazio e descarta qualquer campo a mais", () => {
    expect(revokeOtherSessionsSchema.parse({})).toEqual({});
    expect(
      revokeOtherSessionsSchema.parse({ userId: "outra", token: "x" }),
    ).toEqual({});
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["texto", "tudo"],
    ["lista", []],
  ])("recusa o que não é objeto (%s)", (_name, input) => {
    expect(revokeOtherSessionsSchema.safeParse(input).success).toBe(false);
  });
});
