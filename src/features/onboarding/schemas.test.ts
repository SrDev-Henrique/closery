import { describe, expect, it } from "vitest";

import { firstFieldErrors } from "@/features/admin/schemas";

import { SAME_SECTOR_MESSAGE } from "./messages";
import {
  completeSetupSchema,
  copyBetweenSectorsSchema,
  deleteByIdSchema,
} from "./schemas";

const ID_A = "11111111-1111-4111-8111-111111111111";
const ID_B = "22222222-2222-4222-8222-222222222222";
const INVALID_ID = "Registro inválido. Atualize a página.";

describe("deleteByIdSchema", () => {
  it("aceita um id (uuid) e devolve só ele", () => {
    expect(deleteByIdSchema.parse({ id: ID_A })).toEqual({ id: ID_A });
  });

  it("ignora campo a mais (o cliente não decide mais nada além do id)", () => {
    expect(deleteByIdSchema.parse({ id: ID_A, force: true })).toEqual({
      id: ID_A,
    });
  });

  it("recusa id ausente, vazio, malformado, número e objeto, com a mensagem em português", () => {
    for (const input of [
      {},
      { id: "" },
      { id: "abc" },
      { id: 1 },
      { id: null },
      { id: { $ne: "" } },
      { id: `${ID_A} ` },
      null,
      undefined,
      "texto",
      [],
    ]) {
      const parsed = deleteByIdSchema.safeParse(input);
      expect(parsed.success, JSON.stringify(input)).toBe(false);
    }
    const parsed = deleteByIdSchema.safeParse({ id: "abc" });
    if (parsed.success) throw new Error("devia falhar");
    expect(firstFieldErrors(parsed.error)).toEqual({ id: INVALID_ID });
  });
});

describe("copyBetweenSectorsSchema", () => {
  it("aceita dois setores diferentes", () => {
    expect(
      copyBetweenSectorsSchema.parse({ fromSectorId: ID_A, toSectorId: ID_B }),
    ).toEqual({ fromSectorId: ID_A, toSectorId: ID_B });
  });

  it("recusa o mesmo setor dos dois lados, com a mensagem na origem", () => {
    const parsed = copyBetweenSectorsSchema.safeParse({
      fromSectorId: ID_A,
      toSectorId: ID_A,
    });

    if (parsed.success) throw new Error("devia falhar");
    expect(parsed.error.issues[0]?.message).toBe(SAME_SECTOR_MESSAGE);
    expect(firstFieldErrors(parsed.error)).toEqual({
      fromSectorId: SAME_SECTOR_MESSAGE,
    });
  });

  it("recusa campo ausente, malformado ou do tipo errado, e aponta o campo", () => {
    const missing = copyBetweenSectorsSchema.safeParse({ fromSectorId: ID_A });
    if (missing.success) throw new Error("devia falhar");
    expect(firstFieldErrors(missing.error)).toEqual({ toSectorId: INVALID_ID });

    const both = copyBetweenSectorsSchema.safeParse({
      fromSectorId: "x",
      toSectorId: 3,
    });
    if (both.success) throw new Error("devia falhar");
    expect(firstFieldErrors(both.error)).toEqual({
      fromSectorId: INVALID_ID,
      toSectorId: INVALID_ID,
    });

    for (const input of [{}, null, undefined, "texto", []]) {
      expect(
        copyBetweenSectorsSchema.safeParse(input).success,
        JSON.stringify(input),
      ).toBe(false);
    }
  });
});

describe("completeSetupSchema", () => {
  it("aceita o objeto vazio e descarta o que vier a mais (quem conclui vem da sessão)", () => {
    expect(completeSetupSchema.parse({})).toEqual({});
    expect(completeSetupSchema.parse({ userId: "outro", force: true })).toEqual(
      {},
    );
  });

  it("recusa o que nem é objeto", () => {
    for (const input of [null, undefined, "texto", 1, true]) {
      expect(completeSetupSchema.safeParse(input).success, String(input)).toBe(
        false,
      );
    }
  });
});
