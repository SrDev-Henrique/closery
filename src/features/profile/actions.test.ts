import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from "vitest";

import { user } from "@/db/schema/auth";
import type { AvatarCombo } from "@/lib/avatarParts";

import { authzOf } from "../../../test/authz";
import { createTestDb, resetDb, type TestDb } from "../../../test/db";
import { insertSector, insertUser } from "../../../test/fixtures";
import {
  AVATAR_INVALID_MESSAGE,
  AVATAR_TAKEN_MESSAGE,
  PROFILE_NAME_REQUIRED_MESSAGE,
} from "./messages";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  revalidatePath: vi.fn(),
  database: { current: undefined as unknown },
  touched: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({ requireUser: mocks.requireUser }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/db", () => ({
  get db() {
    mocks.touched();
    return mocks.database.current;
  },
}));

import { saveAvatarAction, saveProfileAction } from "./actions";

const REDIRECT_TO_LOGIN = Object.assign(new Error("NEXT_REDIRECT"), {
  digest: "NEXT_REDIRECT;replace;/login;307;",
});

const COMBO: AvatarCombo = {
  hair: 11,
  eyes: 3,
  brows: 8,
  nose: 2,
  lips: 20,
  beard: 0,
  glasses: 0,
  body: 6,
  bg: "ffd5dc",
};
const COMBO_FACE = "11-03-08-02-20-00-00-06";
const BEFORE = new Date("2026-11-01T08:15:00.000Z");

let client: PGlite;
let db: TestDb;
let sectorId: string;
let consoleError: MockInstance;

beforeAll(async () => {
  ({ client, db } = await createTestDb());
  mocks.database.current = db;
});

afterAll(async () => {
  await client.close();
});

beforeEach(async () => {
  await resetDb(client);
  sectorId = (await insertSector(db, "ULD")).id;
  mocks.requireUser.mockReset();
  mocks.revalidatePath.mockReset();
  mocks.touched.mockReset();
  consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  consoleError.mockRestore();
  vi.restoreAllMocks();
});

// Quem está logado: uma pessoa de verdade no banco (a action grava na linha dela).
async function signIn(
  input: { profileCompletedAt?: Date | null; name?: string } = {},
) {
  const created = await insertUser(db, {
    role: "operator",
    sectorId,
    ...input,
  });
  mocks.requireUser.mockResolvedValue(
    authzOf({ role: "operator", userId: created.id, sectorId }),
  );
  return created.id;
}

async function readUser(id: string) {
  const [row] = await db.select().from(user).where(eq(user.id, id));
  if (!row) throw new Error("usuário não encontrado");
  return row;
}

// redirect() lança um erro cujo `digest` carrega o destino.
async function redirectDigest(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof Error && "digest" in error) {
      return String(error.digest);
    }
    throw error;
  }
  throw new Error("a action devia redirecionar");
}

describe("saveProfileAction: portão", () => {
  it("sem sessão: o redirect do portão sobe e nada é tocado (nem banco, nem cache)", async () => {
    mocks.requireUser.mockRejectedValue(REDIRECT_TO_LOGIN);

    await expect(
      saveProfileAction({ name: "Ana", avatar: COMBO }),
    ).rejects.toBe(REDIRECT_TO_LOGIN);

    expect(mocks.touched).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("o portão aceita o perfil por completar (é a action do primeiro acesso)", async () => {
    await signIn();

    await redirectDigest(saveProfileAction({ name: "Ana", avatar: null }));

    expect(mocks.requireUser).toHaveBeenCalledTimes(1);
    expect(mocks.requireUser).toHaveBeenCalledWith({
      allowIncompleteProfile: true,
    });
  });
});

describe("saveProfileAction: entrada inválida", () => {
  it("nome vazio: INVALID_INPUT no campo name, sem tocar no banco", async () => {
    await signIn();
    mocks.touched.mockReset();

    const result = await saveProfileAction({ name: "   ", avatar: COMBO });

    expect(result).toEqual({
      ok: false,
      code: "INVALID_INPUT",
      message: PROFILE_NAME_REQUIRED_MESSAGE,
      fieldErrors: { name: PROFILE_NAME_REQUIRED_MESSAGE },
    });
    expect(mocks.touched).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("nome com 41 caracteres: recusado", async () => {
    await signIn();

    const result = await saveProfileAction({
      name: "a".repeat(41),
      avatar: null,
    });

    expect(result).toMatchObject({
      ok: false,
      code: "INVALID_INPUT",
      fieldErrors: { name: expect.stringContaining("40") },
    });
  });

  it("avatar fora do catálogo: recusado, nada gravado", async () => {
    const id = await signIn({ name: "Nome do convite" });
    const before = await readUser(id);

    for (const avatar of [
      { ...COMBO, hair: 31 },
      { ...COMBO, eyes: 0 },
      { ...COMBO, beard: 13 },
      { ...COMBO, bg: "000000" },
      { face: COMBO_FACE, bg: "ffd5dc" },
      "11-03-08-02-20-00-00-06",
      {},
      undefined,
    ]) {
      const result = await saveProfileAction({ name: "Ana", avatar });
      expect(result, JSON.stringify(avatar)).toMatchObject({
        ok: false,
        code: "INVALID_INPUT",
      });
    }
    expect(await readUser(id)).toEqual(before);
  });

  it("avatar inválido devolve a mensagem do avatar no campo avatar", async () => {
    await signIn();

    const result = await saveProfileAction({
      name: "Ana",
      avatar: { ...COMBO, nose: 99 },
    });

    expect(result).toMatchObject({
      ok: false,
      code: "INVALID_INPUT",
      fieldErrors: { avatar: AVATAR_INVALID_MESSAGE },
    });
  });

  it("entrada que nem é objeto: INVALID_INPUT genérico", async () => {
    await signIn();

    for (const input of [null, undefined, 42, "texto", []]) {
      const result = await saveProfileAction(input);
      expect(result).toMatchObject({ ok: false, code: "INVALID_INPUT" });
    }
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});

describe("saveProfileAction: primeiro acesso", () => {
  it("grava, revalida o grupo (app) e redireciona para o Início", async () => {
    const id = await signIn({ name: "Nome do convite" });

    const digest = await redirectDigest(
      saveProfileAction({ name: "  Ana   Teste ", avatar: COMBO }),
    );

    expect(digest).toMatch(/^NEXT_REDIRECT;(replace|push);\/;/);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/(app)", "layout");
    const row = await readUser(id);
    expect(row.name).toBe("Ana Teste");
    expect(row.avatarFace).toBe(COMBO_FACE);
    expect(row.avatarBg).toBe("ffd5dc");
    expect(row.profileCompletedAt).not.toBeNull();
  });

  it("sem avatar também conclui o perfil e vai ao Início", async () => {
    const id = await signIn();

    const digest = await redirectDigest(
      saveProfileAction({ name: "Ana", avatar: null }),
    );

    expect(digest).toMatch(/^NEXT_REDIRECT;(replace|push);\/;/);
    const row = await readUser(id);
    expect(row.avatarFace).toBeNull();
    expect(row.profileCompletedAt).not.toBeNull();
  });

  it("a combinação de outra pessoa: AVATAR_TAKEN, sem redirecionar, sem revalidar, nada gravado", async () => {
    await insertUser(db, {
      role: "operator",
      sectorId,
      avatarFace: COMBO_FACE,
      avatarBg: "ffd5dc",
      profileCompletedAt: BEFORE,
    });
    const id = await signIn({ name: "Nome do convite" });
    const before = await readUser(id);

    const result = await saveProfileAction({ name: "Bruno", avatar: COMBO });

    expect(result).toEqual({
      ok: false,
      code: "AVATAR_TAKEN",
      message: AVATAR_TAKEN_MESSAGE,
      fieldErrors: { avatar: AVATAR_TAKEN_MESSAGE },
    });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
    expect(await readUser(id)).toEqual(before);
  });
});

// O perfil já concluído (em outra aba, por exemplo): a action devolve `ok` sem redirecionar e o cliente do
// primeiro acesso leva ao Início. A Conta não passa por aqui: ela só edita o avatar (`saveAvatarAction`).
describe("saveProfileAction: perfil já concluído", () => {
  it("devolve ok, revalida o grupo (app) e não redireciona", async () => {
    const id = await signIn({ profileCompletedAt: BEFORE, name: "Ana" });

    const result = await saveProfileAction({
      name: "Ana Maria",
      avatar: COMBO,
    });

    expect(result).toEqual({ ok: true });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/(app)", "layout");
    const row = await readUser(id);
    expect(row.name).toBe("Ana Maria");
    expect(row.avatarFace).toBe(COMBO_FACE);
    expect(row.profileCompletedAt).toEqual(BEFORE);
  });

  it("remover o avatar (`null`) vale e mantém o perfil concluído", async () => {
    const id = await signIn({ profileCompletedAt: BEFORE });
    await saveProfileAction({ name: "Ana", avatar: COMBO });

    const result = await saveProfileAction({ name: "Ana", avatar: null });

    expect(result).toEqual({ ok: true });
    const row = await readUser(id);
    expect(row.avatarFace).toBeNull();
    expect(row.avatarBg).toBeNull();
    expect(row.profileCompletedAt).toEqual(BEFORE);
  });

  it("regravar a própria combinação passa", async () => {
    await signIn({ profileCompletedAt: BEFORE });

    expect(await saveProfileAction({ name: "Ana", avatar: COMBO })).toEqual({
      ok: true,
    });
    expect(await saveProfileAction({ name: "Ana B", avatar: COMBO })).toEqual({
      ok: true,
    });
  });
});

describe("saveProfileAction: só o próprio usuário", () => {
  it("um `userId` na entrada não escolhe quem é editado: a sessão manda", async () => {
    const other = await insertUser(db, {
      role: "operator",
      sectorId,
      name: "Outra Pessoa",
      profileCompletedAt: BEFORE,
    });
    const me = await signIn({ profileCompletedAt: BEFORE, name: "Eu" });

    const result = await saveProfileAction({
      name: "Nome novo",
      avatar: null,
      userId: other.id,
      id: other.id,
    });

    expect(result).toEqual({ ok: true });
    expect((await readUser(me)).name).toBe("Nome novo");
    expect((await readUser(other.id)).name).toBe("Outra Pessoa");
  });

  it("um administrador também edita só o próprio perfil", async () => {
    const admin = await insertUser(db, {
      role: "admin",
      sectorId: null,
      name: "Admin",
      profileCompletedAt: BEFORE,
    });
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "admin", userId: admin.id }),
    );
    const other = await insertUser(db, {
      role: "operator",
      sectorId,
      name: "Operador",
    });

    await saveProfileAction({ name: "Admin Novo", avatar: null });

    expect((await readUser(admin.id)).name).toBe("Admin Novo");
    expect((await readUser(other.id)).name).toBe("Operador");
  });
});

describe("saveProfileAction: falha inesperada", () => {
  it("erro do banco vira INTERNAL com texto genérico, sem vazar o erro", async () => {
    await signIn();
    vi.spyOn(db, "update").mockImplementation((() => {
      throw new Error("senha do banco: segredo");
    }) as never);

    const result = await saveProfileAction({ name: "Ana", avatar: null });

    expect(result).toMatchObject({ ok: false, code: "INTERNAL" });
    expect(JSON.stringify(result)).not.toContain("segredo");
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});

// A Conta só edita o avatar: `saveAvatarAction` é a do diálogo "Editar avatar", com o portão completo.
describe("saveAvatarAction: portão", () => {
  it("sem sessão: o redirect do portão sobe e nada é tocado (nem banco, nem cache)", async () => {
    mocks.requireUser.mockRejectedValue(REDIRECT_TO_LOGIN);

    await expect(saveAvatarAction({ avatar: COMBO })).rejects.toBe(
      REDIRECT_TO_LOGIN,
    );

    expect(mocks.touched).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("perfil por completar: o portão completo redireciona para o primeiro acesso e nada é gravado", async () => {
    const id = await signIn({
      profileCompletedAt: null,
      name: "Nome do convite",
    });
    const before = await readUser(id);
    const toProfile = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;replace;/perfil/configurar;307;",
    });
    mocks.requireUser.mockRejectedValue(toProfile);
    mocks.touched.mockReset();

    await expect(saveAvatarAction({ avatar: COMBO })).rejects.toBe(toProfile);

    expect(mocks.touched).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
    expect(await readUser(id)).toEqual(before);
  });

  it("usa o portão completo, sem a opção do perfil por completar (essa é só da saveProfileAction)", async () => {
    await signIn({ profileCompletedAt: BEFORE });

    await saveAvatarAction({ avatar: null });

    expect(mocks.requireUser).toHaveBeenCalledTimes(1);
    expect(mocks.requireUser).toHaveBeenCalledWith();
  });
});

describe("saveAvatarAction: entrada inválida", () => {
  it("avatar fora do catálogo, fundo fora da paleta e `undefined`: INVALID_INPUT no campo avatar, nada gravado", async () => {
    const id = await signIn({ profileCompletedAt: BEFORE });
    await saveAvatarAction({ avatar: COMBO });
    const before = await readUser(id);
    mocks.revalidatePath.mockReset();
    mocks.touched.mockReset();

    for (const avatar of [
      { ...COMBO, hair: 31 },
      { ...COMBO, eyes: 0 },
      { ...COMBO, beard: 13 },
      { ...COMBO, bg: "000000" },
      { face: COMBO_FACE, bg: "ffd5dc" },
      "11-03-08-02-20-00-00-06",
      {},
      undefined,
    ]) {
      const result = await saveAvatarAction({ avatar });
      expect(result, JSON.stringify(avatar)).toMatchObject({
        ok: false,
        code: "INVALID_INPUT",
        fieldErrors: { avatar: AVATAR_INVALID_MESSAGE },
      });
    }
    expect(mocks.touched).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
    expect(await readUser(id)).toEqual(before);
  });

  it("entrada que nem é objeto, ou sem o campo avatar: INVALID_INPUT, sem tocar no banco", async () => {
    await signIn({ profileCompletedAt: BEFORE });
    mocks.touched.mockReset();

    for (const input of [null, undefined, 42, "texto", [], {}]) {
      const result = await saveAvatarAction(input);
      expect(result, JSON.stringify(input)).toMatchObject({
        ok: false,
        code: "INVALID_INPUT",
      });
    }
    expect(mocks.touched).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});

describe("saveAvatarAction: gravação", () => {
  it("grava só o avatar, revalida o grupo (app) e devolve ok, sem redirecionar", async () => {
    const id = await signIn({ profileCompletedAt: BEFORE, name: "Ana" });

    const result = await saveAvatarAction({ avatar: COMBO });

    expect(result).toEqual({ ok: true });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/(app)", "layout");
    const row = await readUser(id);
    expect(row.avatarFace).toBe(COMBO_FACE);
    expect(row.avatarBg).toBe("ffd5dc");
    expect(row.name).toBe("Ana");
    expect(row.profileCompletedAt).toEqual(BEFORE);
  });

  it("um nome de 41 a 60 caracteres não impede de salvar o avatar (a saveProfileAction o recusaria)", async () => {
    const longName = "a".repeat(55);
    const id = await signIn({ profileCompletedAt: BEFORE, name: longName });

    const result = await saveAvatarAction({ avatar: COMBO });

    expect(result).toEqual({ ok: true });
    const row = await readUser(id);
    expect(row.name).toBe(longName);
    expect(row.avatarFace).toBe(COMBO_FACE);
  });

  it("remover o avatar (`null`) vale, libera a combinação e mantém o perfil concluído", async () => {
    const id = await signIn({ profileCompletedAt: BEFORE });
    await saveAvatarAction({ avatar: COMBO });

    const result = await saveAvatarAction({ avatar: null });

    expect(result).toEqual({ ok: true });
    const row = await readUser(id);
    expect(row.avatarFace).toBeNull();
    expect(row.avatarBg).toBeNull();
    expect(row.profileCompletedAt).toEqual(BEFORE);
  });

  it("regravar a própria combinação passa", async () => {
    await signIn({ profileCompletedAt: BEFORE });

    expect(await saveAvatarAction({ avatar: COMBO })).toEqual({ ok: true });
    expect(await saveAvatarAction({ avatar: COMBO })).toEqual({ ok: true });
  });

  it("a combinação de outra pessoa: AVATAR_TAKEN, sem revalidar, nada gravado", async () => {
    await insertUser(db, {
      role: "operator",
      sectorId,
      avatarFace: COMBO_FACE,
      avatarBg: "ffd5dc",
      profileCompletedAt: BEFORE,
    });
    const id = await signIn({ profileCompletedAt: BEFORE });
    const before = await readUser(id);

    const result = await saveAvatarAction({ avatar: COMBO });

    expect(result).toEqual({
      ok: false,
      code: "AVATAR_TAKEN",
      message: AVATAR_TAKEN_MESSAGE,
      fieldErrors: { avatar: AVATAR_TAKEN_MESSAGE },
    });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
    expect(await readUser(id)).toEqual(before);
  });

  it("dois salvamentos em sequência da mesma combinação por pessoas diferentes: o segundo falha e nada é gravado", async () => {
    const firstId = await signIn({ profileCompletedAt: BEFORE });
    expect(await saveAvatarAction({ avatar: COMBO })).toEqual({ ok: true });

    const secondId = await signIn({ profileCompletedAt: BEFORE });
    const before = await readUser(secondId);
    mocks.revalidatePath.mockReset();

    const second = await saveAvatarAction({ avatar: COMBO });

    expect(second).toMatchObject({ ok: false, code: "AVATAR_TAKEN" });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
    expect(await readUser(secondId)).toEqual(before);
    expect((await readUser(firstId)).avatarFace).toBe(COMBO_FACE);
  });
});

describe("saveAvatarAction: só o próprio usuário", () => {
  it("um `userId` na entrada não escolhe quem é editado: a sessão manda", async () => {
    const other = await insertUser(db, {
      role: "operator",
      sectorId,
      name: "Outra Pessoa",
      profileCompletedAt: BEFORE,
    });
    const me = await signIn({ profileCompletedAt: BEFORE, name: "Eu" });

    const result = await saveAvatarAction({
      avatar: COMBO,
      userId: other.id,
      id: other.id,
    });

    expect(result).toEqual({ ok: true });
    expect((await readUser(me)).avatarFace).toBe(COMBO_FACE);
    expect((await readUser(other.id)).avatarFace).toBeNull();
  });

  it("um administrador também edita só o próprio avatar", async () => {
    const admin = await insertUser(db, {
      role: "admin",
      sectorId: null,
      name: "Admin",
      profileCompletedAt: BEFORE,
    });
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "admin", userId: admin.id }),
    );
    const other = await insertUser(db, {
      role: "operator",
      sectorId,
      name: "Operador",
    });

    await saveAvatarAction({ avatar: COMBO });

    expect((await readUser(admin.id)).avatarFace).toBe(COMBO_FACE);
    expect((await readUser(other.id)).avatarFace).toBeNull();
  });
});

describe("saveAvatarAction: falha inesperada", () => {
  it("erro do banco vira INTERNAL com texto genérico, sem vazar o erro", async () => {
    await signIn({ profileCompletedAt: BEFORE });
    vi.spyOn(db, "update").mockImplementation((() => {
      throw new Error("senha do banco: segredo");
    }) as never);

    const result = await saveAvatarAction({ avatar: null });

    expect(result).toMatchObject({ ok: false, code: "INTERNAL" });
    expect(JSON.stringify(result)).not.toContain("segredo");
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});
