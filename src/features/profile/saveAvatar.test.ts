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
  vi,
} from "vitest";

import { user } from "@/db/schema/auth";
import type { Authz } from "@/features/authz/authz";

import { authzOf } from "../../../test/authz";
import { createTestDb, resetDb, type TestDb } from "../../../test/db";
import { insertSector, insertUser } from "../../../test/fixtures";
import { AVATAR_COMBO_INDEX } from "./avatarClaim";
import { AVATAR_RACE_MESSAGE, AVATAR_TAKEN_MESSAGE } from "./messages";
import { saveAvatar } from "./saveAvatar";
import { saveProfile } from "./saveProfile";
import type { SaveAvatarInput } from "./schemas";

const BEFORE = new Date("2026-11-01T08:15:00.000Z");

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
  sectorId = (await insertSector(db, "ULD")).id;
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function person(
  input: {
    name?: string;
    avatarFace?: string | null;
    avatarBg?: string | null;
    profileCompletedAt?: Date | null;
    deactivatedAt?: Date | null;
  } = {},
): Promise<{ id: string; actor: Authz }> {
  const created = await insertUser(db, {
    role: "operator",
    sectorId,
    profileCompletedAt: BEFORE,
    ...input,
  });
  return {
    id: created.id,
    actor: authzOf({ role: "operator", userId: created.id, sectorId }),
  };
}

async function readUser(id: string) {
  const [row] = await db.select().from(user).where(eq(user.id, id));
  if (!row) throw new Error("usuário não encontrado");
  return row;
}

function avatar(face: string, bg: string): SaveAvatarInput {
  return { avatar: { face, bg } };
}

describe("saveAvatar: gravação", () => {
  it("grava só o rosto e o fundo; nome e perfil concluído ficam como estavam", async () => {
    const ana = await person({ name: "Ana Teste" });
    const before = await readUser(ana.id);

    const result = await saveAvatar(db, ana.actor, avatar(FACE, "ffd5dc"));

    expect(result).toEqual({ ok: true });
    const row = await readUser(ana.id);
    expect(row.avatarFace).toBe(FACE);
    expect(row.avatarBg).toBe("ffd5dc");
    expect(row.name).toBe("Ana Teste");
    expect(row.profileCompletedAt).toEqual(BEFORE);
    // O resto da linha (papel, setor, e-mail, desativação) não se mexe; só o `updatedAt` acompanha o UPDATE.
    expect({
      ...row,
      avatarFace: before.avatarFace,
      avatarBg: before.avatarBg,
      updatedAt: before.updatedAt,
    }).toEqual(before);
  });

  it("nunca conclui o perfil: quem ainda não o concluiu continua por concluir", async () => {
    const ana = await person({ profileCompletedAt: null });

    const result = await saveAvatar(db, ana.actor, avatar(FACE, "ffd5dc"));

    expect(result.ok).toBe(true);
    expect((await readUser(ana.id)).profileCompletedAt).toBeNull();
  });

  it("um nome de 41 a 60 caracteres (o teto do convite, P154) não impede de salvar o avatar", async () => {
    const longName = "a".repeat(60);
    const ana = await person({ name: longName });

    const result = await saveAvatar(db, ana.actor, avatar(FACE, "ffd5dc"));

    expect(result).toEqual({ ok: true });
    const row = await readUser(ana.id);
    expect(row.name).toBe(longName);
    expect(row.avatarFace).toBe(FACE);
  });

  it("troca o avatar que já existia", async () => {
    const ana = await person({ avatarFace: FACE, avatarBg: "ffd5dc" });

    const result = await saveAvatar(
      db,
      ana.actor,
      avatar(OTHER_FACE, "b6e3f4"),
    );

    expect(result.ok).toBe(true);
    expect(await readUser(ana.id)).toMatchObject({
      avatarFace: OTHER_FACE,
      avatarBg: "b6e3f4",
    });
  });

  it("aceita o rosto com todas as partes no máximo e no mínimo", async () => {
    const ana = await person();

    for (const [face, bg] of [
      ["30-05-13-20-30-12-11-25", "cfd8dc"],
      ["01-01-01-01-01-00-00-01", "b6e3f4"],
    ] as const) {
      expect((await saveAvatar(db, ana.actor, avatar(face, bg))).ok).toBe(true);
      expect(await readUser(ana.id)).toMatchObject({
        avatarFace: face,
        avatarBg: bg,
      });
    }
  });

  it("só a linha de quem salva muda: as outras pessoas ficam como estavam", async () => {
    const ana = await person({ name: "Ana" });
    const bruno = await person({
      name: "Bruno",
      avatarFace: OTHER_FACE,
      avatarBg: "b6e3f4",
    });
    const carla = await person({ name: "Carla" });
    const beforeBruno = await readUser(bruno.id);
    const beforeCarla = await readUser(carla.id);

    await saveAvatar(db, ana.actor, avatar(FACE, "ffd5dc"));

    expect(await readUser(bruno.id)).toEqual(beforeBruno);
    expect(await readUser(carla.id)).toEqual(beforeCarla);
  });

  it("quem não existe (sessão de um usuário apagado): NOT_FOUND e nada gravado", async () => {
    const ghost = authzOf({
      role: "operator",
      userId: "nao-existe",
      sectorId,
    });
    const bystander = await person({ name: "Ana" });
    const before = await readUser(bystander.id);

    const result = await saveAvatar(db, ghost, avatar(FACE, "ffd5dc"));

    expect(result).toMatchObject({ ok: false, code: "NOT_FOUND" });
    expect(await readUser(bystander.id)).toEqual(before);
  });
});

describe("saveAvatar: unicidade da combinação (rosto + fundo)", () => {
  it("o mesmo rosto com outro fundo passa", async () => {
    await person({ avatarFace: FACE, avatarBg: "ffd5dc" });
    const bruno = await person();

    const result = await saveAvatar(db, bruno.actor, avatar(FACE, "b6e3f4"));

    expect(result.ok).toBe(true);
    expect(await readUser(bruno.id)).toMatchObject({
      avatarFace: FACE,
      avatarBg: "b6e3f4",
    });
  });

  it("outro rosto com o mesmo fundo passa", async () => {
    await person({ avatarFace: FACE, avatarBg: "ffd5dc" });
    const bruno = await person();

    const result = await saveAvatar(
      db,
      bruno.actor,
      avatar(OTHER_FACE, "ffd5dc"),
    );

    expect(result.ok).toBe(true);
  });

  it("a mesma combinação de outra pessoa: AVATAR_TAKEN no campo avatar, nada gravado", async () => {
    await person({ name: "Ana", avatarFace: FACE, avatarBg: "ffd5dc" });
    const bruno = await person({
      name: "Bruno",
      avatarFace: OTHER_FACE,
      avatarBg: "b6e3f4",
    });
    const before = await readUser(bruno.id);

    const result = await saveAvatar(db, bruno.actor, avatar(FACE, "ffd5dc"));

    expect(result).toEqual({
      ok: false,
      code: "AVATAR_TAKEN",
      message: AVATAR_TAKEN_MESSAGE,
      fieldErrors: { avatar: AVATAR_TAKEN_MESSAGE },
    });
    // O avatar que ele já tinha continua: a gravação inteira é recusada.
    expect(await readUser(bruno.id)).toEqual(before);
  });

  it("a combinação de uma pessoa desativada também conta (o índice único conta)", async () => {
    await person({
      avatarFace: FACE,
      avatarBg: "ffd5dc",
      deactivatedAt: BEFORE,
    });
    const bruno = await person();

    const result = await saveAvatar(db, bruno.actor, avatar(FACE, "ffd5dc"));

    expect(result).toMatchObject({ ok: false, code: "AVATAR_TAKEN" });
    expect((await readUser(bruno.id)).avatarFace).toBeNull();
  });

  it("duas gravações seguidas da mesma combinação: a primeira fica, a segunda é recusada sem escrever", async () => {
    const ana = await person();
    const bruno = await person({
      avatarFace: OTHER_FACE,
      avatarBg: "b6e3f4",
    });
    const combo = avatar(FACE, "ffd5dc");

    const first = await saveAvatar(db, ana.actor, combo);
    const second = await saveAvatar(db, bruno.actor, combo);

    expect(first.ok).toBe(true);
    expect(second).toMatchObject({ ok: false, code: "AVATAR_TAKEN" });
    expect(await readUser(ana.id)).toMatchObject({
      avatarFace: FACE,
      avatarBg: "ffd5dc",
    });
    // Nada foi gravado na segunda: Bruno fica com o avatar que tinha.
    expect(await readUser(bruno.id)).toMatchObject({
      avatarFace: OTHER_FACE,
      avatarBg: "b6e3f4",
    });
  });

  it("a própria combinação, regravada, passa", async () => {
    const ana = await person({ avatarFace: FACE, avatarBg: "ffd5dc" });

    const result = await saveAvatar(db, ana.actor, avatar(FACE, "ffd5dc"));

    expect(result).toEqual({ ok: true });
    expect(await readUser(ana.id)).toMatchObject({
      avatarFace: FACE,
      avatarBg: "ffd5dc",
    });
  });

  it("remover o avatar (`null`) libera a combinação para outra pessoa", async () => {
    const ana = await person({ avatarFace: FACE, avatarBg: "ffd5dc" });
    const bruno = await person();
    const combo = avatar(FACE, "ffd5dc");

    expect(await saveAvatar(db, bruno.actor, combo)).toMatchObject({
      ok: false,
      code: "AVATAR_TAKEN",
    });

    const removed = await saveAvatar(db, ana.actor, { avatar: null });
    expect(removed).toEqual({ ok: true });
    expect(await readUser(ana.id)).toMatchObject({
      avatarFace: null,
      avatarBg: null,
      profileCompletedAt: BEFORE,
    });

    expect((await saveAvatar(db, bruno.actor, combo)).ok).toBe(true);
    expect(await readUser(bruno.id)).toMatchObject({
      avatarFace: FACE,
      avatarBg: "ffd5dc",
    });
  });

  it("remover quando já não há avatar também passa", async () => {
    const ana = await person();

    expect(await saveAvatar(db, ana.actor, { avatar: null })).toEqual({
      ok: true,
    });
  });

  it("trocar de avatar libera a combinação antiga", async () => {
    const ana = await person({ avatarFace: FACE, avatarBg: "ffd5dc" });
    const bruno = await person();

    await saveAvatar(db, ana.actor, avatar(FACE, "b6e3f4"));
    const result = await saveAvatar(db, bruno.actor, avatar(FACE, "ffd5dc"));

    expect(result.ok).toBe(true);
  });

  it("a regra é a do primeiro acesso: o que o `saveProfile` reservou, o `saveAvatar` recusa", async () => {
    const ana = await person({ profileCompletedAt: null });
    const bruno = await person();
    const now = new Date("2026-12-03T12:00:00.000Z");

    await saveProfile(db, now, ana.actor, {
      name: "Ana",
      avatar: { face: FACE, bg: "ffd5dc" },
    });
    const result = await saveAvatar(db, bruno.actor, avatar(FACE, "ffd5dc"));

    expect(result).toMatchObject({ ok: false, code: "AVATAR_TAKEN" });
  });
});

describe("saveAvatar: corrida (o índice único recusa o que a pré-checagem não viu)", () => {
  // A pré-checagem é a primeira leitura. Aqui ela devolve vazio, como se a outra pessoa ainda não
  // tivesse gravado; o UPDATE então bate no índice único do banco.
  function blindRivalCheck() {
    const realSelect = db.select.bind(db);
    let calls = 0;
    vi.spyOn(db, "select").mockImplementation(((...args: unknown[]) => {
      calls += 1;
      if (calls === 1) {
        return {
          from: () => ({ where: () => ({ limit: async () => [] }) }),
        };
      }
      return (realSelect as (...a: unknown[]) => unknown)(...args);
    }) as never);
  }

  it("23505 no índice da combinação vira AVATAR_RACE, nada é gravado", async () => {
    await person({ avatarFace: FACE, avatarBg: "ffd5dc" });
    const bruno = await person({
      avatarFace: OTHER_FACE,
      avatarBg: "b6e3f4",
    });
    const before = await readUser(bruno.id);
    blindRivalCheck();

    const result = await saveAvatar(db, bruno.actor, avatar(FACE, "ffd5dc"));

    expect(result).toEqual({
      ok: false,
      code: "AVATAR_RACE",
      message: AVATAR_RACE_MESSAGE,
      fieldErrors: { avatar: AVATAR_RACE_MESSAGE },
    });
    vi.restoreAllMocks();
    expect(await readUser(bruno.id)).toEqual(before);
  });

  it("o nome do índice é o da migração 0006", () => {
    expect(AVATAR_COMBO_INDEX).toBe("user_avatar_combo_unique");
  });

  it("outro erro do banco não é engolido: sobe para o runAction tratar", async () => {
    const ana = await person();
    const boom = new Error("falha de conexão");
    vi.spyOn(db, "update").mockImplementation((() => {
      throw boom;
    }) as never);

    await expect(saveAvatar(db, ana.actor, { avatar: null })).rejects.toBe(
      boom,
    );
  });

  it("23505 de OUTRO índice também sobe (só o da combinação vira AVATAR_RACE)", async () => {
    const ana = await person();
    const other = Object.assign(new Error("duplicado"), {
      cause: { code: "23505", constraint: "user_email_unique" },
    });
    vi.spyOn(db, "update").mockImplementation((() => {
      throw other;
    }) as never);

    await expect(
      saveAvatar(db, ana.actor, avatar(FACE, "ffd5dc")),
    ).rejects.toBe(other);
  });
});
