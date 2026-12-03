import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { user } from "@/db/schema/auth";
import { faceKey } from "@/lib/avatarParts";

import { authzOf } from "../../../test/authz";
import { createTestDb, resetDb, type TestDb } from "../../../test/db";
import { insertSector, insertUser } from "../../../test/fixtures";
import { loadProfileFormData } from "./profileView";

const FACE = "11-03-08-02-20-00-00-06";
const OTHER_FACE = "12-03-08-02-20-00-00-06";

let client: PGlite;
let db: TestDb;
let sectorId: string;

beforeAll(async () => {
  ({ client, db } = await createTestDb());
});

afterAll(async () => {
  await client.close();
});

beforeEach(async () => {
  await resetDb(client);
  sectorId = (await insertSector(db, "ULD", { color: "peach" })).id;
});

// A ordem de criação decide o "primeiro administrador": o instante é gravado à mão, porque dois
// inserts seguidos podem cair no mesmo relógio do banco.
async function createdAt(userId: string, at: string) {
  await db
    .update(user)
    .set({ createdAt: new Date(at) })
    .where(eq(user.id, userId));
}

describe("loadProfileFormData", () => {
  it("operador: nome, e-mail, papel, setor com a cor e nenhum avatar quando não montou", async () => {
    const me = await insertUser(db, {
      role: "operator",
      sectorId,
      name: "Ana Teste",
      email: "ana@example.test",
    });

    const data = await loadProfileFormData(
      db,
      authzOf({ role: "operator", userId: me.id, sectorId }),
    );

    expect(data).toEqual({
      name: "Ana Teste",
      email: "ana@example.test",
      role: "operator",
      sector: { name: "ULD", color: "peach" },
      firstAdmin: false,
      avatar: null,
      taken: [],
    });
  });

  it("devolve o avatar gravado como combinação do catálogo", async () => {
    const me = await insertUser(db, {
      role: "operator",
      sectorId,
      avatarFace: FACE,
      avatarBg: "ffd5dc",
    });

    const data = await loadProfileFormData(
      db,
      authzOf({ role: "operator", userId: me.id, sectorId }),
    );

    expect(data?.avatar).toEqual({
      hair: 11,
      eyes: 3,
      brows: 8,
      nose: 2,
      lips: 20,
      beard: 0,
      glasses: 0,
      body: 6,
      bg: "ffd5dc",
    });
    expect(data?.avatar && faceKey(data.avatar)).toBe(FACE);
  });

  it("avatar gravado fora do catálogo (fundo que a paleta não tem) vira sem avatar, sem lançar", async () => {
    const me = await insertUser(db, {
      role: "operator",
      sectorId,
      avatarFace: FACE,
      avatarBg: "123456",
    });

    const data = await loadProfileFormData(
      db,
      authzOf({ role: "operator", userId: me.id, sectorId }),
    );

    expect(data?.avatar).toBeNull();
  });

  it("admin: sem setor, mesmo que o banco guarde um", async () => {
    const me = await insertUser(db, { role: "admin", sectorId });

    const data = await loadProfileFormData(
      db,
      authzOf({ role: "admin", userId: me.id }),
    );

    expect(data?.role).toBe("admin");
    expect(data?.sector).toBeNull();
  });

  it("o administrador mais antigo é o primeiro administrador; o seguinte, não", async () => {
    const first = await insertUser(db, { role: "admin", sectorId: null });
    const second = await insertUser(db, { role: "admin", sectorId: null });
    await createdAt(first.id, "2026-11-01T08:00:00Z");
    await createdAt(second.id, "2026-11-02T08:00:00Z");

    const firstData = await loadProfileFormData(
      db,
      authzOf({ role: "admin", userId: first.id }),
    );
    const secondData = await loadProfileFormData(
      db,
      authzOf({ role: "admin", userId: second.id }),
    );

    expect(firstData?.firstAdmin).toBe(true);
    expect(secondData?.firstAdmin).toBe(false);
  });

  it("operador mais antigo que todos não é primeiro administrador (a nota é só do admin)", async () => {
    const operator = await insertUser(db, { role: "operator", sectorId });
    await createdAt(operator.id, "2026-10-01T08:00:00Z");
    const admin = await insertUser(db, { role: "admin", sectorId: null });
    await createdAt(admin.id, "2026-11-01T08:00:00Z");

    const operatorData = await loadProfileFormData(
      db,
      authzOf({ role: "operator", userId: operator.id, sectorId }),
    );
    const adminData = await loadProfileFormData(
      db,
      authzOf({ role: "admin", userId: admin.id }),
    );

    expect(operatorData?.firstAdmin).toBe(false);
    // Há alguém criado antes do admin: ele não é a primeira conta.
    expect(adminData?.firstAdmin).toBe(false);
  });

  it("as combinações em uso são as das outras pessoas, nunca a da própria", async () => {
    const me = await insertUser(db, {
      role: "operator",
      sectorId,
      avatarFace: FACE,
      avatarBg: "ffd5dc",
    });
    await insertUser(db, {
      role: "operator",
      sectorId,
      avatarFace: OTHER_FACE,
      avatarBg: "b6e3f4",
    });

    const data = await loadProfileFormData(
      db,
      authzOf({ role: "operator", userId: me.id, sectorId }),
    );

    expect(data?.taken).toEqual([{ face: OTHER_FACE, bg: "b6e3f4" }]);
  });

  it("pessoa que não existe mais: null", async () => {
    const data = await loadProfileFormData(
      db,
      authzOf({ role: "operator", userId: "ninguem", sectorId }),
    );

    expect(data).toBeNull();
  });
});
