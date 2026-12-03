import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { destination, item, shift } from "@/db/schema/catalog";
import { invite } from "@/db/schema/invites";
import { sector } from "@/db/schema/sectors";
import type { Authz } from "@/features/authz/authz";

import { authzOf } from "../../../test/authz";
import { createTestDb, resetDb, type TestDb } from "../../../test/db";
import {
  insertDestination,
  insertHandover,
  insertItem,
  insertSector,
  insertShift,
  insertUser,
  setSetupCompletedAt,
} from "../../../test/fixtures";
import { readSetupCompletedAt } from "./setupState";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  revalidatePath: vi.fn(),
  database: { current: undefined as unknown },
  touched: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock("@/lib/auth", () => ({
  authEnv: { baseURL: "https://closery.example.test" },
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/db", () => ({
  get db() {
    mocks.touched();
    return mocks.database.current;
  },
}));

import {
  cancelInviteAction,
  completeSetupAction,
  copyItemsAction,
  copyShiftsAction,
  createDestinationAction,
  createInviteAction,
  createItemAction,
  createSectorAction,
  createShiftAction,
  deleteDestinationAction,
  deleteItemAction,
  deleteSectorAction,
  deleteShiftAction,
  updateDestinationAction,
  updateItemAction,
  updateSectorAction,
  updateShiftAction,
} from "./actions";

const NOT_FOUND = Object.assign(new Error("NEXT_HTTP_ERROR_FALLBACK;404"), {
  digest: "NEXT_HTTP_ERROR_FALLBACK;404",
});
const REDIRECT_TO_LOGIN = Object.assign(new Error("NEXT_REDIRECT"), {
  digest: "NEXT_REDIRECT;replace;/login;307;",
});
const UNKNOWN_ID = "00000000-0000-4000-8000-0000000000ff";
const DONE = new Date("2026-12-01T10:00:00.000Z");

let client: PGlite;
let db: TestDb;
let admin: Authz;

beforeAll(async () => {
  ({ client, db } = await createTestDb());
  mocks.database.current = db;
});

afterAll(async () => {
  await client.close();
});

beforeEach(async () => {
  await resetDb(client);
  await setSetupCompletedAt(db, null);
  mocks.requireAdmin.mockReset();
  mocks.revalidatePath.mockReset();
  mocks.touched.mockReset();
  const created = await insertUser(db, { role: "admin", sectorId: null });
  admin = authzOf({ role: "admin", userId: created.id });
  mocks.requireAdmin.mockResolvedValue(admin);
});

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

// Todas as actions, com uma entrada qualquer: o guarda tem de recusar antes de olhar a entrada.
const ALL_ACTIONS: ReadonlyArray<
  [string, (input?: unknown) => Promise<unknown>]
> = [
  ["createSectorAction", createSectorAction],
  ["updateSectorAction", updateSectorAction],
  ["deleteSectorAction", deleteSectorAction],
  ["createShiftAction", createShiftAction],
  ["updateShiftAction", updateShiftAction],
  ["deleteShiftAction", deleteShiftAction],
  ["copyShiftsAction", copyShiftsAction],
  ["createItemAction", createItemAction],
  ["updateItemAction", updateItemAction],
  ["deleteItemAction", deleteItemAction],
  ["copyItemsAction", copyItemsAction],
  ["createDestinationAction", createDestinationAction],
  ["updateDestinationAction", updateDestinationAction],
  ["deleteDestinationAction", deleteDestinationAction],
  ["createInviteAction", createInviteAction],
  ["cancelInviteAction", cancelInviteAction],
  ["completeSetupAction", completeSetupAction],
];

describe("o portão: toda action pede administrador, com a configuração e o perfil por concluir aceitos", () => {
  it.each(
    ALL_ACTIONS,
  )("%s chama requireAdmin com as duas liberações", async (_name, action) => {
    // A entrada inválida basta: o que interessa é a chamada do portão, que vem antes de tudo.
    await action({}).catch(() => undefined);

    expect(mocks.requireAdmin).toHaveBeenCalledWith({
      allowIncompleteProfile: true,
      allowIncompleteSetup: true,
    });
  });

  it.each(
    ALL_ACTIONS,
  )("%s: operador (404 do portão) não toca o banco nem revalida", async (_name, action) => {
    const uld = await insertSector(db, "ULD");
    mocks.requireAdmin.mockRejectedValue(NOT_FOUND);
    mocks.touched.mockClear();

    await expect(action({ id: uld.id, name: "X" })).rejects.toBe(NOT_FOUND);

    expect(mocks.touched).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
    expect(await db.select().from(sector)).toHaveLength(1);
  });

  it.each(
    ALL_ACTIONS,
  )("%s: sem sessão (redirect do portão) sobe o redirect e nada é tocado", async (_name, action) => {
    mocks.requireAdmin.mockRejectedValue(REDIRECT_TO_LOGIN);
    mocks.touched.mockClear();

    expect(await redirectDigest(action({}))).toBe(
      "NEXT_REDIRECT;replace;/login;307;",
    );

    expect(mocks.touched).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});

describe("setores", () => {
  it("cria o setor, devolve o id e NÃO revalida (a tela atualiza com o refresh)", async () => {
    const result = await createSectorAction({ name: " ULD ", color: "sky" });

    if (!result.ok) throw new Error(result.message);
    const [row] = await db
      .select()
      .from(sector)
      .where(eq(sector.id, result.id));
    expect(row).toMatchObject({ name: "ULD", color: "sky", active: true });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("nome vazio, nome repetido (sem diferenciar maiúscula) e cor fora da paleta são recusados", async () => {
    await insertSector(db, "ULD");

    expect(
      await createSectorAction({ name: "  ", color: "lilac" }),
    ).toMatchObject({ ok: false, code: "INVALID_INPUT" });
    expect(
      await createSectorAction({ name: "uld", color: "lilac" }),
    ).toMatchObject({ ok: false, code: "NAME_TAKEN" });
    expect(
      await createSectorAction({ name: "Carga", color: "vermelho" }),
    ).toMatchObject({ ok: false, code: "INVALID_INPUT" });
    expect(await db.select().from(sector)).toHaveLength(1);
  });

  it("renomeia e troca a cor", async () => {
    const uld = await insertSector(db, "ULD");

    const result = await updateSectorAction({
      id: uld.id,
      name: "ULD 2",
      color: "pink",
    });

    expect(result).toEqual({ ok: true });
    const [row] = await db.select().from(sector).where(eq(sector.id, uld.id));
    expect(row).toMatchObject({ name: "ULD 2", color: "pink" });
  });

  it("renomear para o nome de outro setor: NAME_TAKEN, e nada muda", async () => {
    const uld = await insertSector(db, "ULD");
    await insertSector(db, "Carga");

    expect(
      await updateSectorAction({ id: uld.id, name: "Carga", color: "lilac" }),
    ).toMatchObject({ ok: false, code: "NAME_TAKEN" });
    const [row] = await db.select().from(sector).where(eq(sector.id, uld.id));
    expect(row?.name).toBe("ULD");
  });

  it("exclui o setor (e os turnos e itens dele) enquanto a configuração está em andamento", async () => {
    const uld = await insertSector(db, "ULD");
    await insertShift(db, { sectorId: uld.id });
    await insertItem(db, { sectorId: uld.id });

    expect(await deleteSectorAction({ id: uld.id })).toEqual({ ok: true });

    expect(await db.select().from(sector)).toHaveLength(0);
    expect(await db.select().from(shift)).toHaveLength(0);
    expect(await db.select().from(item)).toHaveLength(0);
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("excluir: id malformado, ausente e vazio são recusados antes do banco", async () => {
    for (const input of [{ id: "abc" }, {}, { id: "" }, null, undefined, "x"]) {
      expect(
        await deleteSectorAction(input),
        JSON.stringify(input),
      ).toMatchObject({
        ok: false,
        code: "INVALID_INPUT",
      });
    }
  });

  it("excluir depois de concluída a configuração: SETUP_COMPLETED, e o setor fica", async () => {
    const uld = await insertSector(db, "ULD");
    await setSetupCompletedAt(db, DONE);

    expect(await deleteSectorAction({ id: uld.id })).toMatchObject({
      ok: false,
      code: "SETUP_COMPLETED",
    });
    expect(await db.select().from(sector)).toHaveLength(1);
  });

  it("excluir setor com pessoa ativa: SECTOR_IN_USE", async () => {
    const uld = await insertSector(db, "ULD");
    await insertUser(db, { role: "operator", sectorId: uld.id });

    expect(await deleteSectorAction({ id: uld.id })).toMatchObject({
      ok: false,
      code: "SECTOR_IN_USE",
    });
  });
});

describe("turnos", () => {
  it("cria o turno (com a hora normalizada) e devolve o id e os avisos de sobreposição", async () => {
    const uld = await insertSector(db, "ULD");

    const result = await createShiftAction({
      sectorId: uld.id,
      name: "Manhã",
      startsAt: "06:00",
      endsAt: "14:00",
    });

    if (!result.ok) throw new Error(result.message);
    expect(result.warnings).toEqual([]);
    const [row] = await db.select().from(shift).where(eq(shift.id, result.id));
    expect(row).toMatchObject({ name: "Manhã", sectorId: uld.id });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("sobreposição de horário não bloqueia: vem como aviso", async () => {
    const uld = await insertSector(db, "ULD");
    await insertShift(db, {
      sectorId: uld.id,
      name: "Manhã",
      startsAt: "06:00",
      endsAt: "14:00",
    });

    const result = await createShiftAction({
      sectorId: uld.id,
      name: "Meio",
      startsAt: "12:00",
      endsAt: "20:00",
    });

    if (!result.ok) throw new Error(result.message);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it("entrada inválida: nome vazio, hora fora do formato, setor que não existe", async () => {
    const uld = await insertSector(db, "ULD");

    expect(
      await createShiftAction({
        sectorId: uld.id,
        name: "",
        startsAt: "06:00",
        endsAt: "14:00",
      }),
    ).toMatchObject({ ok: false, code: "INVALID_INPUT" });
    expect(
      await createShiftAction({
        sectorId: uld.id,
        name: "Manhã",
        startsAt: "6h",
        endsAt: "14:00",
      }),
    ).toMatchObject({ ok: false, code: "INVALID_INPUT" });
    expect(
      await createShiftAction({
        sectorId: UNKNOWN_ID,
        name: "Manhã",
        startsAt: "06:00",
        endsAt: "14:00",
      }),
    ).toMatchObject({ ok: false, code: "NOT_FOUND" });
    expect(await db.select().from(shift)).toHaveLength(0);
  });

  it("nome repetido no mesmo setor: NAME_TAKEN; em outro setor vale", async () => {
    const uld = await insertSector(db, "ULD");
    const carga = await insertSector(db, "Carga");
    await insertShift(db, { sectorId: uld.id, name: "Manhã" });

    expect(
      await createShiftAction({
        sectorId: uld.id,
        name: "manhã",
        startsAt: "06:00",
        endsAt: "14:00",
      }),
    ).toMatchObject({ ok: false, code: "NAME_TAKEN" });
    expect(
      await createShiftAction({
        sectorId: carga.id,
        name: "Manhã",
        startsAt: "06:00",
        endsAt: "14:00",
      }),
    ).toMatchObject({ ok: true });
  });

  it("edita o turno", async () => {
    const uld = await insertSector(db, "ULD");
    const created = await insertShift(db, { sectorId: uld.id, name: "Manhã" });

    const result = await updateShiftAction({
      id: created.id,
      name: "Manhã 2",
      startsAt: "05:00",
      endsAt: "13:00",
    });

    expect(result).toMatchObject({ ok: true });
    const [row] = await db.select().from(shift).where(eq(shift.id, created.id));
    expect(row?.name).toBe("Manhã 2");
  });

  it("exclui o turno; depois de concluída, recusa", async () => {
    const uld = await insertSector(db, "ULD");
    const first = await insertShift(db, { sectorId: uld.id });
    const second = await insertShift(db, { sectorId: uld.id });

    expect(await deleteShiftAction({ id: first.id })).toEqual({ ok: true });
    await setSetupCompletedAt(db, DONE);
    expect(await deleteShiftAction({ id: second.id })).toMatchObject({
      ok: false,
      code: "SETUP_COMPLETED",
    });
    expect(await db.select().from(shift)).toHaveLength(1);
  });

  it("turno de uma passagem não sai: IN_USE", async () => {
    const uld = await insertSector(db, "ULD");
    const created = await insertShift(db, { sectorId: uld.id });
    await insertHandover(db, { sectorId: uld.id, shiftId: created.id });

    expect(await deleteShiftAction({ id: created.id })).toMatchObject({
      ok: false,
      code: "IN_USE",
    });
  });

  it("copia os turnos entre setores e devolve a quantidade", async () => {
    const uld = await insertSector(db, "ULD");
    const carga = await insertSector(db, "Carga");
    await insertShift(db, { sectorId: uld.id, name: "A" });
    await insertShift(db, { sectorId: uld.id, name: "B" });

    const result = await copyShiftsAction({
      fromSectorId: uld.id,
      toSectorId: carga.id,
    });

    expect(result).toEqual({ ok: true, count: 2 });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("copiar: mesmo setor, id malformado e destino que já tem turno são recusados", async () => {
    const uld = await insertSector(db, "ULD");
    const carga = await insertSector(db, "Carga");
    await insertShift(db, { sectorId: uld.id });
    await insertShift(db, { sectorId: carga.id });

    expect(
      await copyShiftsAction({ fromSectorId: uld.id, toSectorId: uld.id }),
    ).toMatchObject({
      ok: false,
      code: "INVALID_INPUT",
      message: "Escolha outro setor para copiar.",
    });
    expect(
      await copyShiftsAction({ fromSectorId: "abc", toSectorId: uld.id }),
    ).toMatchObject({ ok: false, code: "INVALID_INPUT" });
    expect(
      await copyShiftsAction({ fromSectorId: uld.id, toSectorId: carga.id }),
    ).toMatchObject({ ok: false, code: "COPY_UNAVAILABLE" });
    expect(await db.select().from(shift)).toHaveLength(2);
  });
});

describe("itens", () => {
  it("cria o item com a unidade da lista e com a unidade 'Outro'", async () => {
    const uld = await insertSector(db, "ULD");

    const standard = await createItemAction({
      sectorId: uld.id,
      name: "Rede",
      unitChoice: "unidade",
      unitOther: "",
      kind: "control",
    });
    const other = await createItemAction({
      sectorId: uld.id,
      name: "Lona",
      unitChoice: "outro",
      unitOther: "metro quadrado",
      kind: "stock",
    });

    expect(standard.ok).toBe(true);
    expect(other.ok).toBe(true);
    const rows = await db.select().from(item).orderBy(item.sortOrder);
    expect(rows.map((row) => [row.name, row.unit, row.kind])).toEqual([
      ["Rede", "unidade", "control"],
      ["Lona", "metro quadrado", "stock"],
    ]);
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("'Outro' sem a unidade escrita, unidade fora da lista e tipo inválido são recusados", async () => {
    const uld = await insertSector(db, "ULD");
    const base = {
      sectorId: uld.id,
      name: "Rede",
      unitChoice: "unidade",
      unitOther: "",
      kind: "control",
    };

    expect(
      await createItemAction({ ...base, unitChoice: "outro", unitOther: "" }),
    ).toMatchObject({ ok: false, code: "INVALID_INPUT" });
    expect(
      await createItemAction({ ...base, unitChoice: "quilômetro" }),
    ).toMatchObject({ ok: false, code: "INVALID_INPUT" });
    expect(await createItemAction({ ...base, kind: "livre" })).toMatchObject({
      ok: false,
      code: "INVALID_INPUT",
    });
    expect(await db.select().from(item)).toHaveLength(0);
  });

  it("nome repetido no setor: NAME_TAKEN", async () => {
    const uld = await insertSector(db, "ULD");
    await insertItem(db, { sectorId: uld.id, name: "Rede" });

    expect(
      await createItemAction({
        sectorId: uld.id,
        name: "REDE",
        unitChoice: "unidade",
        unitOther: "",
        kind: "control",
      }),
    ).toMatchObject({ ok: false, code: "NAME_TAKEN" });
  });

  it("edita o item (nome, unidade e tipo)", async () => {
    const uld = await insertSector(db, "ULD");
    const created = await insertItem(db, { sectorId: uld.id, name: "Rede" });

    const result = await updateItemAction({
      id: created.id,
      name: "Fita",
      unitChoice: "rolo",
      unitOther: "",
      kind: "stock",
    });

    expect(result).toEqual({ ok: true });
    const [row] = await db.select().from(item).where(eq(item.id, created.id));
    expect(row).toMatchObject({ name: "Fita", unit: "rolo", kind: "stock" });
  });

  it("editar com a unidade 'Outro' vazia é recusado, e o item fica", async () => {
    const uld = await insertSector(db, "ULD");
    const created = await insertItem(db, { sectorId: uld.id, name: "Rede" });

    expect(
      await updateItemAction({
        id: created.id,
        name: "Rede",
        unitChoice: "outro",
        unitOther: "   ",
        kind: "control",
      }),
    ).toMatchObject({ ok: false, code: "INVALID_INPUT" });
    const [row] = await db.select().from(item).where(eq(item.id, created.id));
    expect(row?.unit).toBe("unidade");
  });

  it("exclui o item; depois de concluída, recusa; não encontrado: NOT_FOUND", async () => {
    const uld = await insertSector(db, "ULD");
    const first = await insertItem(db, { sectorId: uld.id });
    const second = await insertItem(db, { sectorId: uld.id });

    expect(await deleteItemAction({ id: first.id })).toEqual({ ok: true });
    expect(await deleteItemAction({ id: first.id })).toMatchObject({
      ok: false,
      code: "NOT_FOUND",
    });
    await setSetupCompletedAt(db, DONE);
    expect(await deleteItemAction({ id: second.id })).toMatchObject({
      ok: false,
      code: "SETUP_COMPLETED",
    });
    expect(await db.select().from(item)).toHaveLength(1);
  });

  it("copia os itens entre setores e devolve a quantidade; de novo para o mesmo destino é recusado", async () => {
    const uld = await insertSector(db, "ULD");
    const carga = await insertSector(db, "Carga");
    await insertItem(db, { sectorId: uld.id, name: "Rede" });
    await insertItem(db, { sectorId: uld.id, name: "Fita" });
    await insertItem(db, { sectorId: uld.id, name: "Lona" });

    expect(
      await copyItemsAction({ fromSectorId: uld.id, toSectorId: carga.id }),
    ).toEqual({ ok: true, count: 3 });
    expect(
      await copyItemsAction({ fromSectorId: uld.id, toSectorId: carga.id }),
    ).toMatchObject({ ok: false, code: "COPY_UNAVAILABLE" });
    expect(await db.select().from(item)).toHaveLength(6);
  });
});

describe("destinos", () => {
  it("cria, renomeia e exclui o destino", async () => {
    const created = await createDestinationAction({ name: " Almoxarifado " });
    if (!created.ok) throw new Error(created.message);

    expect(
      await updateDestinationAction({ id: created.id, name: "Oficina" }),
    ).toEqual({ ok: true });
    const [row] = await db
      .select()
      .from(destination)
      .where(eq(destination.id, created.id));
    expect(row?.name).toBe("Oficina");

    expect(await deleteDestinationAction({ id: created.id })).toEqual({
      ok: true,
    });
    expect(await db.select().from(destination)).toHaveLength(0);
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("nome vazio e nome repetido: recusados", async () => {
    await insertDestination(db, { name: "Oficina" });

    expect(await createDestinationAction({ name: "" })).toMatchObject({
      ok: false,
      code: "INVALID_INPUT",
    });
    expect(await createDestinationAction({ name: "oficina" })).toMatchObject({
      ok: false,
      code: "NAME_TAKEN",
    });
  });

  it("excluir depois de concluída: SETUP_COMPLETED; id desconhecido: NOT_FOUND", async () => {
    const created = await insertDestination(db);

    expect(await deleteDestinationAction({ id: UNKNOWN_ID })).toMatchObject({
      ok: false,
      code: "NOT_FOUND",
    });
    await setSetupCompletedAt(db, DONE);
    expect(await deleteDestinationAction({ id: created.id })).toMatchObject({
      ok: false,
      code: "SETUP_COMPLETED",
    });
    expect(await db.select().from(destination)).toHaveLength(1);
  });
});

describe("convites", () => {
  it("cria o convite com o link do ambiente, convidado pelo administrador da sessão, e não revalida", async () => {
    const uld = await insertSector(db, "ULD");

    const result = await createInviteAction({
      inviteeLabel: "Ana Teste",
      role: "operator",
      sectorId: uld.id,
    });

    if (!result.ok) throw new Error(result.message);
    expect(result.url.startsWith("https://closery.example.test/convite/")).toBe(
      true,
    );
    expect(result.expiresAt).toBeInstanceOf(Date);
    const [row] = await db
      .select()
      .from(invite)
      .where(eq(invite.id, result.id));
    expect(row).toMatchObject({
      invitedBy: admin.userId,
      inviteeLabel: "Ana Teste",
      sectorId: uld.id,
      role: "operator",
    });
    // O banco guarda só o hash: o token do link não é a coluna gravada.
    expect(result.url).not.toContain(row?.tokenHash ?? "never");
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("convite de operador sem setor e papel inválido são recusados", async () => {
    expect(
      await createInviteAction({
        inviteeLabel: "",
        role: "operator",
        sectorId: null,
      }),
    ).toMatchObject({ ok: false, code: "SECTOR_REQUIRED" });
    expect(
      await createInviteAction({
        inviteeLabel: "",
        role: "dono",
        sectorId: null,
      }),
    ).toMatchObject({ ok: false, code: "INVALID_INPUT" });
    expect(await db.select().from(invite)).toHaveLength(0);
  });

  it("convite para um setor inativo ou inexistente é recusado", async () => {
    expect(
      await createInviteAction({
        inviteeLabel: "",
        role: "operator",
        sectorId: UNKNOWN_ID,
      }),
    ).toMatchObject({ ok: false });
    expect(await db.select().from(invite)).toHaveLength(0);
  });

  it("cancela o convite pendente; cancelar de novo: recusado", async () => {
    const created = await createInviteAction({
      inviteeLabel: "",
      role: "admin",
      sectorId: null,
    });
    if (!created.ok) throw new Error(created.message);

    expect(await cancelInviteAction({ id: created.id })).toEqual({ ok: true });
    expect(await cancelInviteAction({ id: created.id })).toMatchObject({
      ok: false,
    });
    expect(await cancelInviteAction({ id: "abc" })).toMatchObject({
      ok: false,
      code: "INVALID_INPUT",
    });
  });
});

describe("completeSetupAction", () => {
  async function readyOperation() {
    const uld = await insertSector(db, "ULD");
    await insertShift(db, { sectorId: uld.id });
    await insertItem(db, { sectorId: uld.id });
    await insertDestination(db);
    return uld;
  }

  it("com tudo certo grava a conclusão, revalida o (app) e leva ao Configurar perfil quando o perfil falta", async () => {
    await readyOperation();
    mocks.requireAdmin.mockResolvedValue({ ...admin, profileCompleted: false });

    const digest = await redirectDigest(completeSetupAction());

    expect(digest).toBe("NEXT_REDIRECT;replace;/perfil/configurar;307;");
    expect(await readSetupCompletedAt(db)).toBeInstanceOf(Date);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/(app)", "layout");
  });

  it("com o perfil já completo (ou sem a informação) leva ao Início", async () => {
    await readyOperation();
    mocks.requireAdmin.mockResolvedValue({ ...admin, profileCompleted: true });

    expect(await redirectDigest(completeSetupAction())).toBe(
      "NEXT_REDIRECT;replace;/;307;",
    );

    await setSetupCompletedAt(db, null);
    mocks.requireAdmin.mockResolvedValue(admin);
    expect(await redirectDigest(completeSetupAction())).toBe(
      "NEXT_REDIRECT;replace;/;307;",
    );
  });

  it("com pendência devolve SETUP_INCOMPLETE com uma mensagem por etapa, sem redirecionar nem revalidar", async () => {
    await insertSector(db, "ULD");

    const result = await completeSetupAction();

    expect(result).toEqual({
      ok: false,
      code: "SETUP_INCOMPLETE",
      message: "ULD ainda não tem turnos.",
      fieldErrors: {
        turnos: "ULD ainda não tem turnos.",
        itens: "ULD ainda não tem itens.",
        destinos: "Cadastre pelo menos um destino.",
      },
    });
    expect(await readSetupCompletedAt(db)).toBeNull();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("segunda chamada (duas abas, clique duplo): também redireciona e a data original fica", async () => {
    await readyOperation();
    await redirectDigest(completeSetupAction());
    const first = await readSetupCompletedAt(db);

    const digest = await redirectDigest(completeSetupAction());

    expect(digest).toBe("NEXT_REDIRECT;replace;/;307;");
    expect(await readSetupCompletedAt(db)).toEqual(first);
  });

  it("erro inesperado do banco vira INTERNAL, sem vazar o texto do erro", async () => {
    await readyOperation();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.touched.mockImplementationOnce(() => {
      throw new Error("senha do banco: segredo");
    });

    const result = await completeSetupAction();

    expect(result).toMatchObject({ ok: false, code: "INTERNAL" });
    if (result.ok) throw new Error("devia falhar");
    expect(result.message).not.toContain("segredo");
    expect(await readSetupCompletedAt(db)).toBeNull();
    vi.restoreAllMocks();
  });
});
