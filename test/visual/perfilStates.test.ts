import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { user } from "@/db/schema/auth";
import { listTakenCombos } from "@/features/profile/takenCombos";
import {
  blockedBackgrounds,
  comboFromStored,
  faceKey,
  isTaken,
  parseFaceKey,
  startingCombo,
} from "@/lib/avatarParts";
import { avatarDataUriFromCombo } from "@/lib/avatarRender";

import { visualPersonAvatarUri } from "../../scripts/visual/seed/avatarArt";
import {
  PROFILE_COMPLETED_AT,
  personCombo,
  storedOf,
  VISUAL_PERSON_KEYS,
} from "../../scripts/visual/seed/profiles";
import { seedState } from "../../scripts/visual/seed/states/index";
import {
  resetVariable,
  restoreVisualProfiles,
  sectorIdByName,
} from "../../scripts/visual/seed/world";
import {
  TWEAKS_TEXTS,
  VISUAL_PEOPLE,
} from "../../scripts/visual/vocabulary.mjs";
import { createTestDb, resetDb, type TestDb } from "../db";
import { NOW, setupWorld, worldSnapshot } from "./cadastrosWorld";

// O perfil das pessoas do mundo visual e os cinco estados da tela Configurar perfil (`perfil:*`), no PGlite dos
// testes: o mundo nasce como o cadastro por convite o deixa (sem avatar e com o perfil por concluir), e todo estado
// o devolve concluído, com a combinação única de cada pessoa.

const PERFIL_STATES = [
  "perfil:sem-avatar",
  "perfil:criando",
  "perfil:admin",
  "perfil:equipe-com-avatares",
  "perfil:completo",
] as const;
const ANA = VISUAL_PEOPLE.ana.email;

let client: PGlite;
let db: TestDb;

beforeAll(async () => {
  ({ client, db } = await createTestDb());
});

afterAll(async () => {
  await client.close();
});

beforeEach(async () => {
  await resetDb(client);
  await setupWorld(db);
});

const apply = (name: string, sector?: string) =>
  seedState(db, name, { now: NOW, sector });

async function profileOf(email: string) {
  const [row] = await db.select().from(user).where(eq(user.email, email));
  if (!row) throw new Error(`teste: ${email} não existe`);
  return row;
}

const colleagues = () =>
  (["bruno", "carla", "diego"] as const).map((key) => VISUAL_PEOPLE[key].email);

/** O mundo sozinho depois de um estado: o alvo de "não deixou nada para o próximo". */
async function alone(name: string) {
  await resetDb(client);
  await setupWorld(db);
  await apply(name);
  return worldSnapshot(db);
}

describe("o mundo base: perfil concluído e avatar único", () => {
  it("o cadastro por convite deixa o perfil por concluir, e qualquer estado o conclui para as quatro pessoas", async () => {
    expect((await profileOf(ANA)).profileCompletedAt).toBeNull();
    await apply("perfil:completo");
    for (const key of VISUAL_PERSON_KEYS) {
      const row = await profileOf(VISUAL_PEOPLE[key].email);
      expect(row.profileCompletedAt, key).toEqual(PROFILE_COMPLETED_AT);
      expect({ face: row.avatarFace, bg: row.avatarBg }, key).toEqual(
        storedOf(personCombo(key)),
      );
    }
  });

  it("cada combinação é válida no catálogo do app e nenhuma repete rosto + fundo", async () => {
    await apply("perfil:completo");
    const rows = await db.select().from(user);
    const keys = rows.map((row) => `${row.avatarFace}|${row.avatarBg}`);
    expect(new Set(keys).size).toBe(4);
    for (const row of rows) {
      expect(
        comboFromStored(row.avatarFace ?? "", row.avatarBg ?? ""),
      ).not.toBe(null);
    }
  });

  it("o papel e o setor são os do mundo: a Ana administradora sem setor e os operadores no ULD", async () => {
    await apply("perfil:completo");
    const uld = await sectorIdByName(db, "ULD");
    const ana = await profileOf(ANA);
    expect(ana.role).toBe("admin");
    expect(ana.sectorId).toBeNull();
    for (const email of colleagues()) {
      const row = await profileOf(email);
      expect(row.role, email).toBe("operator");
      expect(row.sectorId, email).toBe(uld);
    }
  });

  it("o nome editado na tela de perfil volta ao do vocabulário no próximo estado", async () => {
    await apply("perfil:completo");
    await db
      .update(user)
      .set({ name: "Outro Nome" })
      .where(eq(user.email, ANA));
    await apply("perfil:completo");
    expect((await profileOf(ANA)).name).toBe(VISUAL_PEOPLE.ana.name);
  });

  it("o avatar de avatars.json (visualPersonAvatarUri) é o desenho do avatar que o app mostra para a pessoa", async () => {
    await apply("perfil:completo");
    for (const key of VISUAL_PERSON_KEYS) {
      const row = await profileOf(VISUAL_PEOPLE[key].email);
      const combo = comboFromStored(row.avatarFace ?? "", row.avatarBg ?? "");
      if (!combo) throw new Error(`teste: ${key} sem combinação`);
      expect(visualPersonAvatarUri(key), key).toBe(
        avatarDataUriFromCombo(combo),
      );
    }
  });

  it("restoreVisualProfiles é idempotente e só mexe nas quatro pessoas (as de fora não são tocadas)", async () => {
    await apply("equipe:cheio");
    // `updatedAt` muda a cada UPDATE (o banco o grava sozinho): o que importa é que nenhum dado mudou.
    const sortedUsers = async () =>
      (await db.select().from(user))
        .map(({ updatedAt: _updatedAt, ...row }) => row)
        .sort((a, b) => a.id.localeCompare(b.id));
    const before = await sortedUsers();
    expect(before).toHaveLength(4 + TWEAKS_TEXTS.people.length);
    await db.transaction((tx) => restoreVisualProfiles(tx));
    await db.transaction((tx) => restoreVisualProfiles(tx));
    expect(await sortedUsers()).toEqual(before);
  });

  it("restoreVisualProfiles não derruba quem não é do mundo: a pessoa de fora com avatar fica como estava", async () => {
    await apply("equipe:cheio");
    const [outsider] = await db
      .select()
      .from(user)
      .where(eq(user.id, "visual-tweaks-pessoa-01"));
    if (!outsider?.avatarFace) throw new Error("teste: a pessoa de fora");
    await db.transaction((tx) => restoreVisualProfiles(tx));
    const [after] = await db
      .select()
      .from(user)
      .where(eq(user.id, "visual-tweaks-pessoa-01"));
    // Nem o `updatedAt`: nenhum UPDATE chegou nessa linha.
    expect(after).toEqual(outsider);
  });

  it("resetVariable não derruba o índice único: quem tinha a combinação de outra volta sem erro", async () => {
    await apply("perfil:equipe-com-avatares");
    await db.transaction((tx) => resetVariable(tx));
    const ana = await profileOf(ANA);
    expect({ face: ana.avatarFace, bg: ana.avatarBg }).toEqual(
      storedOf(personCombo("ana")),
    );
  });
});

describe("as pessoas de fora dos estados de cadastro", () => {
  it.each([
    "equipe:cheio",
    "setores:cheio",
    "administracao:cheio",
  ])("%s: todas com o perfil concluído e uma combinação válida e única, até em relação às quatro do mundo", async (name) => {
    await apply(name);
    const rows = await db.select().from(user);
    expect(rows.length).toBeGreaterThan(4);
    const keys = new Set<string>();
    for (const row of rows) {
      expect(row.profileCompletedAt, row.email).not.toBeNull();
      expect(
        comboFromStored(row.avatarFace ?? "", row.avatarBg ?? ""),
        row.email,
      ).not.toBeNull();
      keys.add(`${row.avatarFace}|${row.avatarBg}`);
    }
    expect(keys.size).toBe(rows.length);
  });

  it("equipe:cheio tem as 4 do mundo e as 58 do vocabulário, cada uma com o próprio rosto + fundo", async () => {
    await apply("equipe:cheio");
    expect(await db.$count(user)).toBe(4 + TWEAKS_TEXTS.people.length);
  });
});

describe("perfil:*", () => {
  it("sem-avatar: a Ana é operadora do setor do estado, com o perfil por concluir e sem avatar; a equipe segue com os avatares do mundo", async () => {
    await apply("perfil:sem-avatar");
    const ana = await profileOf(ANA);
    expect(ana).toMatchObject({
      role: "operator",
      sectorId: await sectorIdByName(db, "ULD"),
      profileCompletedAt: null,
      avatarFace: null,
      avatarBg: null,
    });
    for (const key of ["bruno", "carla", "diego"] as const) {
      const row = await profileOf(VISUAL_PEOPLE[key].email);
      expect(row.profileCompletedAt, key).not.toBeNull();
      expect({ face: row.avatarFace, bg: row.avatarBg }, key).toEqual(
        storedOf(personCombo(key)),
      );
    }
  });

  it("sem-avatar com --setor: a Ana opera no setor pedido", async () => {
    await apply("perfil:sem-avatar", "Carga");
    expect((await profileOf(ANA)).sectorId).toBe(
      await sectorIdByName(db, "Carga"),
    );
  });

  it("criando: o mesmo banco de sem-avatar (o rascunho nasce no clique em Criar avatar, não no banco)", async () => {
    const semAvatar = await alone("perfil:sem-avatar");
    expect(await alone("perfil:criando")).toEqual(semAvatar);
  });

  it("admin: a Ana segue administradora sem setor, com o perfil por concluir e sem avatar; a equipe fica como no mundo base", async () => {
    await apply("perfil:admin");
    const ana = await profileOf(ANA);
    expect(ana).toMatchObject({
      role: "admin",
      sectorId: null,
      profileCompletedAt: null,
      avatarFace: null,
      avatarBg: null,
    });
    for (const key of ["bruno", "carla", "diego"] as const) {
      const row = await profileOf(VISUAL_PEOPLE[key].email);
      expect(row.profileCompletedAt, key).not.toBeNull();
      expect({ face: row.avatarFace, bg: row.avatarBg }, key).toEqual(
        storedOf(personCombo(key)),
      );
    }
    // A equipe tem avatar, e a combinação da própria Ana nunca entra na lista de "em uso".
    expect(await listTakenCombos(db, ana.id)).toHaveLength(3);
  });

  it("equipe-com-avatares: três colegas com o rosto que o 'Criar avatar' sugere, cada um com um fundo, e o rascunho abre livre com três cores EM USO", async () => {
    await apply("perfil:equipe-com-avatares");
    const ana = await profileOf(ANA);
    expect(ana).toMatchObject({
      role: "operator",
      profileCompletedAt: null,
      avatarFace: null,
    });

    const taken = await listTakenCombos(db, ana.id);
    expect(taken).toHaveLength(3);
    const suggested = startingCombo(() => 0, []);
    // O mesmo cálculo da tela: o rascunho abre na combinação sugerida (livre) e a aba Fundo bloqueia três cores.
    expect(startingCombo(() => 0.5, taken)).toEqual(suggested);
    expect(isTaken(suggested, taken)).toBe(false);
    expect(taken.every((entry) => entry.face === faceKey(suggested))).toBe(
      true,
    );
    expect(new Set(taken.map((entry) => entry.bg)).size).toBe(3);
    expect(blockedBackgrounds(suggested, taken)).toHaveLength(3);
    expect(parseFaceKey(taken[0]?.face ?? "")).not.toBeNull();
  });

  it("completo: o perfil, o papel e o avatar da Ana e das outras voltam ao mundo base", async () => {
    await apply("perfil:equipe-com-avatares");
    await apply("perfil:admin");
    const afterCompleto = await (async () => {
      await apply("perfil:completo");
      return worldSnapshot(db);
    })();
    expect(afterCompleto).toEqual(await alone("perfil:completo"));
    expect((await profileOf(ANA)).profileCompletedAt).toEqual(
      PROFILE_COMPLETED_AT,
    );
  });

  it.each(
    PERFIL_STATES,
  )("%s não deixa nada para o próximo: depois dele, um estado antigo dá o mesmo banco que o estado antigo sozinho", async (name) => {
    const target = await alone("inicio:admin");
    await resetDb(client);
    await setupWorld(db);
    await apply(name);
    await apply("inicio:admin");
    expect(await worldSnapshot(db)).toEqual(target);
  });

  it("os cinco em fila, em qualquer ordem, e depois um estado antigo dão o mesmo banco que ele sozinho", async () => {
    const target = await alone("inicio:admin");
    for (const order of [PERFIL_STATES, [...PERFIL_STATES].reverse()]) {
      await resetDb(client);
      await setupWorld(db);
      for (const name of order) await apply(name);
      await apply("inicio:admin");
      expect(await worldSnapshot(db)).toEqual(target);
    }
  });

  it("depois de cada perfil:* o próximo estado de cadastro encontra a Ana administradora com o perfil concluído", async () => {
    for (const name of PERFIL_STATES) {
      await apply(name);
      await apply("equipe:vazio");
      const ana = await profileOf(ANA);
      expect(ana, name).toMatchObject({
        role: "admin",
        sectorId: null,
        profileCompletedAt: PROFILE_COMPLETED_AT,
      });
    }
  });
});
