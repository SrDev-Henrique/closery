import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { user } from "@/db/schema/auth";
import { destination, item, shift } from "@/db/schema/catalog";
import { handover } from "@/db/schema/handovers";
import { invite } from "@/db/schema/invites";
import { request } from "@/db/schema/requests";
import { sector } from "@/db/schema/sectors";
import { listPendingInvites } from "@/features/admin/teamInvites";
import { completeSetup } from "@/features/onboarding/completeSetup";
import { readSetupCompletedAt } from "@/features/onboarding/setupState";
import { loadValidationSnapshot } from "@/features/onboarding/snapshot";
import {
  initialStep,
  NO_SECTORS_MESSAGE,
  noItemsMessage,
  setupPendings,
} from "@/features/onboarding/validation";
import {
  PROFILE_COMPLETED_AT,
  personCombo,
  storedOf,
} from "../../scripts/visual/seed/profiles";
import { seedState } from "../../scripts/visual/seed/states/index";
import {
  DROPPED_SECTOR,
  PENDING_SECTOR,
} from "../../scripts/visual/seed/states/onboarding";
import {
  findSectorId,
  resetVariable,
  restoreBaseSectors,
  SETUP_COMPLETED_AT,
} from "../../scripts/visual/seed/world";
import {
  VISUAL_DESTINATIONS,
  VISUAL_ITEMS,
  VISUAL_PEOPLE,
  VISUAL_SECTORS,
  VISUAL_SHIFTS,
} from "../../scripts/visual/vocabulary.mjs";
import { createTestDb, resetDb, type TestDb } from "../db";
import { NOW, setupWorld, worldSnapshot } from "./cadastrosWorld";

// O mundo visual e os quatro estados do Onboarding (`onboarding:*`, a tela `/configuracao`), no PGlite dos testes: o
// mundo base nasce com a configuração inicial da operação concluída, e todo estado que não é do Onboarding a devolve
// concluída. O `vazio` apaga setores (o único que o faz) e o próximo estado, qualquer que seja, os recria.

const ONBOARDING_STATES = [
  "onboarding:vazio",
  "onboarding:exemplo",
  "onboarding:pendencia",
  "onboarding:concluido",
] as const;
const ANA = VISUAL_PEOPLE.ana.email;
const OPERATORS = (["bruno", "carla", "diego"] as const).map(
  (key) => VISUAL_PEOPLE[key].email,
);
const BASE_NAMES = VISUAL_SECTORS.map((entry) => entry.name);
const EXAMPLE_NAMES = BASE_NAMES.filter((name) => name !== DROPPED_SECTOR);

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

const apply = (name: string, sectorName?: string) =>
  seedState(db, name, { now: NOW, sector: sectorName });

async function userOf(email: string) {
  const [row] = await db.select().from(user).where(eq(user.email, email));
  if (!row) throw new Error(`teste: ${email} não existe`);
  return row;
}

/**
 * O retrato do banco por chave natural, sem os convites de operador do mundo (`operator|ULD||...`, um por operador): o
 * `onboarding:vazio` os apaga para poder apagar os setores (a FK `ON DELETE RESTRICT` e o CHECK de convite de operador
 * não deixam outro caminho) e nenhum estado os recria. São convites já usados no cadastro das pessoas; o teste "só o
 * vazio apaga os convites de operador do mundo" prova essa única diferença, e todo o resto do mundo tem de voltar igual.
 */
async function snapshot() {
  const world = await worldSnapshot(db);
  return {
    ...world,
    invites: world.invites.filter((line) => !line.startsWith("operator|")),
  };
}

/** O mundo sozinho depois de um estado: o alvo de "não deixou nada para o próximo". */
async function alone(name: string) {
  await resetDb(client);
  await setupWorld(db);
  await apply(name);
  return snapshot();
}

const sectorNames = async () =>
  (await db.select({ name: sector.name }).from(sector))
    .map((row) => row.name)
    .sort((a, b) => a.localeCompare(b, "pt-BR"));

const sorted = (names: readonly string[]) =>
  [...names].sort((a, b) => a.localeCompare(b, "pt-BR"));

describe("o mundo base: a configuração inicial concluída", () => {
  it("o seed base marca a configuração como concluída, num instante anterior a qualquer dado dos estados", async () => {
    expect(await readSetupCompletedAt(db)).toEqual(SETUP_COMPLETED_AT);
    expect(SETUP_COMPLETED_AT.getTime()).toBeLessThan(NOW.getTime());
  });

  it.each([
    "inicio:admin",
    "equipe:cheio",
    "perfil:admin",
    "setores:vazio",
    "onboarding:concluido",
  ])("%s deixa a configuração concluída, igual à do mundo", async (name) => {
    await apply("onboarding:vazio");
    await apply(name);
    expect(await readSetupCompletedAt(db)).toEqual(SETUP_COMPLETED_AT);
  });

  it("resetVariable conclui a configuração que um estado do Onboarding deixou por concluir", async () => {
    await apply("onboarding:exemplo");
    expect(await readSetupCompletedAt(db)).toBeNull();
    await db.transaction((tx) => resetVariable(tx));
    expect(await readSetupCompletedAt(db)).toEqual(SETUP_COMPLETED_AT);
  });
});

describe("onboarding:vazio", () => {
  it("a configuração por concluir e a operação sem setor, turno, item, destino nem convite", async () => {
    await apply("onboarding:vazio");
    expect(await readSetupCompletedAt(db)).toBeNull();
    expect(await db.$count(sector)).toBe(0);
    expect(await db.$count(shift)).toBe(0);
    expect(await db.$count(item)).toBe(0);
    expect(await db.$count(destination)).toBe(0);
    expect(await db.$count(handover)).toBe(0);
    expect(await db.$count(request)).toBe(0);
    const invites = await listPendingInvites(db, { page: 1 }, NOW);
    expect(invites.total).toBe(0);
    // Nenhum convite que cita setor sobra (sem isso o setor não teria como sair).
    expect(
      (await db.select().from(invite)).filter((row) => row.sectorId !== null),
    ).toEqual([]);
  });

  it("a tela abre na etapa Setores, vazia: a única pendência é cadastrar um setor", async () => {
    await apply("onboarding:vazio");
    const snapshot = await loadValidationSnapshot(db);
    expect(initialStep(snapshot)).toBe("setores");
    expect(setupPendings(snapshot).map((pending) => pending.message)).toEqual([
      NO_SECTORS_MESSAGE,
      "Cadastre pelo menos um destino.",
    ]);
  });

  it("a Ana segue administradora, sem setor, ativa e com o perfil e o avatar do mundo", async () => {
    await apply("onboarding:vazio");
    const ana = await userOf(ANA);
    expect(ana).toMatchObject({
      role: "admin",
      sectorId: null,
      deactivatedAt: null,
      profileCompletedAt: PROFILE_COMPLETED_AT,
    });
    expect({ face: ana.avatarFace, bg: ana.avatarBg }).toEqual(
      storedOf(personCombo("ana")),
    );
  });

  it("os três operadores viram administradores desativados e sem setor (a conta e o perfil ficam)", async () => {
    await apply("onboarding:vazio");
    expect(await db.$count(user)).toBe(4);
    for (const email of OPERATORS) {
      const row = await userOf(email);
      expect(row, email).toMatchObject({
        role: "admin",
        sectorId: null,
        profileCompletedAt: PROFILE_COMPLETED_AT,
      });
      expect(row.deactivatedAt, email).toEqual(NOW);
    }
  });

  it("o arquivo do estado não traz setor (nenhum existe) e o caminho com {setor} não teria o que abrir", async () => {
    const file = await apply("onboarding:vazio");
    expect(file.sectors).toEqual({});
    expect(file.sectorId).toBe("");
  });

  it("depois de estados cheios (pessoas e convites de fora, passagens e solicitações) apaga tudo sem erro de chave estrangeira", async () => {
    for (const name of [
      "equipe:cheio",
      "setores:cheio",
      "administracao:cheio",
      "dashboard:dados-admin-escuro",
      "geral:rico",
    ]) {
      await apply(name);
      await apply("onboarding:vazio");
      expect(await db.$count(sector), name).toBe(0);
      expect(await db.$count(user), name).toBe(4);
      expect(await db.$count(handover), name).toBe(0);
      expect(await db.$count(request), name).toBe(0);
    }
  });
});

describe("onboarding:exemplo", () => {
  it("a configuração por concluir, com três setores (sem o que fica de fora), cada um com turnos e itens", async () => {
    await apply("onboarding:exemplo");
    expect(await readSetupCompletedAt(db)).toBeNull();
    expect(await sectorNames()).toEqual(sorted(EXAMPLE_NAMES));
    expect(EXAMPLE_NAMES).toHaveLength(3);
    expect(await db.$count(shift)).toBe(
      EXAMPLE_NAMES.length * VISUAL_SHIFTS.length,
    );
    expect(await db.$count(item)).toBe(
      EXAMPLE_NAMES.reduce(
        (total, name) => total + (VISUAL_ITEMS[name] ?? []).length,
        0,
      ),
    );
    expect(await db.$count(destination)).toBe(VISUAL_DESTINATIONS.length);
  });

  it("um convite pendente, de operador do ULD, criado pela Ana", async () => {
    await apply("onboarding:exemplo");
    const invites = await listPendingInvites(db, { page: 1 }, NOW);
    expect(invites.total).toBe(1);
    expect(invites.rows[0]).toMatchObject({
      role: "operator",
      sectorName: "ULD",
    });
    const ana = await userOf(ANA);
    expect(await db.$count(invite, eq(invite.invitedBy, ana.id))).toBe(1);
  });

  it("a tela abre na Revisão, sem pendência, e a configuração pode ser concluída de verdade", async () => {
    await apply("onboarding:exemplo");
    const snapshot = await loadValidationSnapshot(db);
    expect(setupPendings(snapshot)).toEqual([]);
    expect(initialStep(snapshot)).toBe("revisao");
    expect(await completeSetup(db, NOW)).toEqual({ ok: true });
    expect(await readSetupCompletedAt(db)).toEqual(NOW);
  });

  it("a equipe segue como no mundo base: os três operadores ativos no ULD", async () => {
    await apply("onboarding:exemplo");
    const uld = await findSectorId(db, "ULD");
    for (const email of OPERATORS) {
      expect(await userOf(email), email).toMatchObject({
        role: "operator",
        sectorId: uld,
        deactivatedAt: null,
      });
    }
  });
});

describe("onboarding:pendencia", () => {
  it("o setor da pendência fica sem itens e os outros dois seguem com os deles", async () => {
    await apply("onboarding:pendencia");
    expect(await readSetupCompletedAt(db)).toBeNull();
    expect(await sectorNames()).toEqual(sorted(EXAMPLE_NAMES));
    const pendingId = await findSectorId(db, PENDING_SECTOR);
    expect(await db.$count(item, eq(item.sectorId, pendingId ?? ""))).toBe(0);
    for (const name of EXAMPLE_NAMES.filter(
      (entry) => entry !== PENDING_SECTOR,
    )) {
      expect(
        await db.$count(
          item,
          eq(item.sectorId, (await findSectorId(db, name)) ?? ""),
        ),
        name,
      ).toBeGreaterThan(0);
    }
    expect(await db.$count(shift)).toBe(
      EXAMPLE_NAMES.length * VISUAL_SHIFTS.length,
    );
  });

  it("a tela abre na etapa Itens com a pendência do setor, e o servidor recusa o Concluir", async () => {
    await apply("onboarding:pendencia");
    const snapshot = await loadValidationSnapshot(db);
    expect(initialStep(snapshot)).toBe("itens");
    expect(setupPendings(snapshot).map((pending) => pending.message)).toEqual([
      noItemsMessage([PENDING_SECTOR]),
    ]);
    expect(await completeSetup(db, NOW)).toMatchObject({
      ok: false,
      code: "SETUP_INCOMPLETE",
    });
    expect(await readSetupCompletedAt(db)).toBeNull();
  });

  it("o convite pendente do exemplo também está lá", async () => {
    await apply("onboarding:pendencia");
    expect((await listPendingInvites(db, { page: 1 }, NOW)).total).toBe(1);
  });
});

describe("onboarding:concluido", () => {
  it("volta ao mundo base inteiro: setores, turnos, itens, destinos, equipe e a configuração concluída", async () => {
    const baseline = await alone("onboarding:concluido");
    expect(baseline.sectors).toHaveLength(BASE_NAMES.length);
    expect(baseline.setup).toEqual([SETUP_COMPLETED_AT.toISOString()]);
    for (const name of ONBOARDING_STATES) {
      await apply(name);
      await apply("onboarding:concluido");
      expect(await snapshot(), name).toEqual(baseline);
    }
  });

  it("depois do vazio recria os quatro setores, com ids novos, e o arquivo do estado traz os ids de depois", async () => {
    await apply("onboarding:vazio");
    const file = await apply("onboarding:concluido");
    expect(Object.keys(file.sectors).sort()).toEqual(sorted(BASE_NAMES));
    for (const name of BASE_NAMES) {
      expect(file.sectors[name], name).toBe(await findSectorId(db, name));
    }
    expect(file.sectorId).toBe(file.sectors.ULD);
    for (const email of OPERATORS) {
      expect(await userOf(email), email).toMatchObject({
        role: "operator",
        sectorId: file.sectors.ULD,
        deactivatedAt: null,
      });
    }
  });

  it("os setores recriados voltam na ordem do vocabulário (o app os ordena por criação)", async () => {
    await apply("onboarding:vazio");
    await apply("onboarding:concluido");
    const rows = await db.select().from(sector);
    const byCreation = [...rows].sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
    );
    expect(byCreation.map((row) => row.name)).toEqual(BASE_NAMES);
  });
});

describe("os convites de operador do mundo", () => {
  it("só o vazio apaga os três (já usados no cadastro): os outros estados do Onboarding os deixam, e o mundo volta sem eles", async () => {
    const operatorInvites = async () =>
      (await worldSnapshot(db)).invites.filter((line) =>
        line.startsWith("operator|"),
      );
    expect(await operatorInvites()).toHaveLength(OPERATORS.length);
    // O exemplo e a pendência somam o convite pendente que eles criam; o reset do estado seguinte o apaga.
    for (const name of ["onboarding:exemplo", "onboarding:pendencia"]) {
      await apply(name);
      expect(await operatorInvites(), name).toHaveLength(OPERATORS.length + 1);
    }
    await apply("onboarding:concluido");
    expect(await operatorInvites()).toHaveLength(OPERATORS.length);
    await apply("onboarding:vazio");
    expect(await operatorInvites()).toEqual([]);
    await apply("onboarding:concluido");
    expect(await operatorInvites()).toEqual([]);
  });
});

describe("depois do vazio, qualquer estado encontra o mundo", () => {
  it.each([
    "inicio:admin",
    "equipe:cheio",
    "perfil:sem-avatar",
    "dashboard:dados-admin-escuro",
    "passagem-de-turno:sem-turnos",
    "turnos:vazio",
  ])("%s dá o mesmo banco que ele sozinho", async (name) => {
    const target = await alone(name);
    await resetDb(client);
    await setupWorld(db);
    await apply("onboarding:vazio");
    await apply(name);
    expect(await snapshot()).toEqual(target);
  });

  it("com o --setor de um setor do mundo (Carga), o estado roda e abre nele", async () => {
    await apply("onboarding:vazio");
    const file = await apply("inicio:admin", "Carga");
    expect(file.sector).toBe("Carga");
    expect(file.sectorId).toBe(file.sectors.Carga);
    expect(file.sectorId).not.toBe("");
  });

  it("um setor que nem o mundo tem continua recusado, antes de o reset zerar qualquer coisa", async () => {
    await apply("onboarding:vazio");
    await expect(apply("inicio:admin", "Setor que não existe")).rejects.toThrow(
      "setor Setor que não existe não existe",
    );
    // O reset não rodou (só os setores foram recriados, que é aditivo): a configuração segue por concluir e as pessoas
    // seguem como o vazio as deixou.
    expect(await readSetupCompletedAt(db)).toBeNull();
    expect(await userOf(OPERATORS[0] ?? "")).toMatchObject({ role: "admin" });
  });
});

describe("restoreBaseSectors", () => {
  it("não faz nada num mundo inteiro: nenhum id muda", async () => {
    const before = await db.select().from(sector);
    await restoreBaseSectors(db);
    await restoreBaseSectors(db);
    expect(await db.select().from(sector)).toEqual(before);
  });

  it("acrescenta só o que falta, com a cor do vocabulário, e é idempotente", async () => {
    await apply("onboarding:exemplo");
    expect(await sectorNames()).not.toContain(DROPPED_SECTOR);
    await restoreBaseSectors(db);
    await restoreBaseSectors(db);
    expect(await sectorNames()).toEqual(sorted(BASE_NAMES));
    const [restored] = await db
      .select()
      .from(sector)
      .where(eq(sector.name, DROPPED_SECTOR));
    expect(restored?.color).toBe(
      VISUAL_SECTORS.find((entry) => entry.name === DROPPED_SECTOR)?.color,
    );
  });
});

describe("os quatro estados do Onboarding", () => {
  it.each(
    ONBOARDING_STATES,
  )("%s não deixa nada para o próximo: depois dele, um estado antigo dá o mesmo banco que o estado antigo sozinho", async (name) => {
    const target = await alone("inicio:admin");
    await resetDb(client);
    await setupWorld(db);
    await apply(name);
    await apply("inicio:admin");
    expect(await snapshot()).toEqual(target);
  });

  it("os quatro em fila, em qualquer ordem, e depois um estado antigo dão o mesmo banco que ele sozinho", async () => {
    const target = await alone("inicio:admin");
    for (const order of [ONBOARDING_STATES, [...ONBOARDING_STATES].reverse()]) {
      await resetDb(client);
      await setupWorld(db);
      for (const name of order) await apply(name);
      await apply("inicio:admin");
      expect(await snapshot()).toEqual(target);
    }
  });

  it("o mesmo estado duas vezes dá o mesmo banco (aplicar de novo não acumula)", async () => {
    for (const name of ONBOARDING_STATES) {
      await apply(name);
      const once = await snapshot();
      await apply(name);
      expect(await snapshot(), name).toEqual(once);
    }
  });

  it("depois de cada onboarding:* o próximo estado de cadastro encontra a Ana administradora com o perfil concluído", async () => {
    for (const name of ONBOARDING_STATES) {
      await apply(name);
      await apply("equipe:vazio");
      expect(await userOf(ANA), name).toMatchObject({
        role: "admin",
        sectorId: null,
        profileCompletedAt: PROFILE_COMPLETED_AT,
      });
    }
  });
});
