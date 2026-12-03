// Os estados da tela de configuração inicial da operação (`/configuracao`, o Onboarding do primeiro administrador), para o
// painel de Tweaks do app visual: a Ana com a configuração por concluir. Rodam depois do `resetVariable`, que já devolveu o
// mundo base inteiro (4 setores, os turnos, itens e destinos deles, as quatro pessoas) e marcou a configuração como
// concluída (`SETUP_COMPLETED_AT`): por isso `concluido` não precisa fazer nada, e nenhum estado daqui deixa rastro para o
// próximo.
//
// Os três primeiros REABREM a configuração (`operation_settings.setup_completed_at` nulo): o `requireAdmin` leva a Ana a
// `/configuracao` em qualquer página até ela concluir. A etapa em que a tela abre não é gravada em lugar nenhum: sai dos
// dados (`initialStep`, src/features/onboarding/validation.ts): sem setor, Setores; setor sem turno, Turnos; sem item,
// Itens; sem destino, Destinos; senão, Revisão.
//
// O `vazio` é o único estado do painel que apaga setores de verdade (a P150 pedia isso para os `vazio` de Setores, Equipe e
// Administração): as FKs `ON DELETE RESTRICT` e o CHECK do operador mandam o resto. Os três operadores não têm mais setor
// para morar, então viram administradores desativados (a conta, a senha e o perfil ficam), os convites que citam setor
// saem (os de operador, já usados, e os cancelados pelo reset) e as passagens e solicitações já saíram no reset. O próximo
// estado recria tudo: `restoreBaseSectors` (os setores, com id novo), `restoreBaseCatalog` (turnos, itens e destinos),
// `restoreVisualProfiles` (papel, setor e perfil das pessoas) e `deactivatedAt` nulo. Só não volta o convite de operador
// que o `vazio` apagou (o `seed base` o criou para o `visual:people` cadastrar a pessoa; quem já está cadastrado não precisa).
import { eq, inArray, isNotNull } from "drizzle-orm";

import { user } from "@/db/schema/auth";
import { destination, item, shift } from "@/db/schema/catalog";
import { invite } from "@/db/schema/invites";
import { sector } from "@/db/schema/sectors";

import { insertInvite, setSetupCompletedAt } from "../../../../test/fixtures";
import { TWEAKS_TEXTS, VISUAL_PEOPLE } from "../../vocabulary.mjs";
import {
  DEFAULT_SECTOR,
  findSectorId,
  type SeedDb,
  userIdByEmail,
} from "../world";
import type { StateContext, StateSeeder } from "./index";

/** O setor do mundo base que o `exemplo` e a `pendencia` deixam de fora: a operação de exemplo tem três setores. */
export const DROPPED_SECTOR = "Rampa";
/** O setor que a `pendencia` deixa sem itens: a Revisão não o aceita e a tela abre na etapa Itens. */
export const PENDING_SECTOR = "Carga";

const OPERATOR_EMAILS = Object.values(VISUAL_PEOPLE)
  .filter((person) => person.role === "operator")
  .map((person) => person.email);

/** Reabre a configuração: a Ana (e qualquer administrador) volta a ser levada a `/configuracao`. */
async function reopenSetup(db: SeedDb): Promise<void> {
  await setSetupCompletedAt(db, null);
}

/** Apaga um setor pelo nome, com o que o cita (turnos, itens e convites); sem o setor, não faz nada. */
async function removeSector(db: SeedDb, name: string): Promise<void> {
  const id = await findSectorId(db, name);
  if (!id) return;
  await db.delete(item).where(eq(item.sectorId, id));
  await db.delete(shift).where(eq(shift.sectorId, id));
  await db.delete(invite).where(eq(invite.sectorId, id));
  await db.delete(sector).where(eq(sector.id, id));
}

/**
 * A operação de exemplo: o mundo base sem o `DROPPED_SECTOR` (ULD, Carga e Operações, cada um com turnos e itens),
 * os 5 destinos e UM convite pendente (um operador do ULD, criado pela Ana), com a configuração por concluir.
 */
async function seedExample(db: SeedDb, ctx: StateContext): Promise<void> {
  await removeSector(db, DROPPED_SECTOR);
  const home = await findSectorId(db, DEFAULT_SECTOR);
  if (!home) throw new Error(`setor ${DEFAULT_SECTOR} não existe`);
  await insertInvite(db, {
    role: "operator",
    sectorId: home,
    inviteeLabel: TWEAKS_TEXTS.inviteLabels[0] ?? null,
    invitedBy: await userIdByEmail(db, VISUAL_PEOPLE.ana.email),
    now: ctx.now,
    createdAt: ctx.now,
  });
  await reopenSetup(db);
}

export const ONBOARDING_STATES: Record<
  "vazio" | "exemplo" | "pendencia" | "concluido",
  StateSeeder
> = {
  // O primeiro administrador numa operação sem nada: nenhum setor, turno, item, destino nem convite. A tela abre na etapa
  // Setores, vazia. Os três operadores viram administradores desativados e sem setor (ver o cabeçalho do arquivo); a Ana
  // segue administradora sem setor, ativa e com o perfil concluído.
  vazio: async (db, ctx) => {
    await db
      .update(user)
      .set({ role: "admin", sectorId: null, deactivatedAt: ctx.now })
      .where(inArray(user.email, OPERATOR_EMAILS));
    await db.delete(item);
    await db.delete(shift);
    await db.delete(destination);
    await db.delete(invite).where(isNotNull(invite.sectorId));
    await db.delete(sector);
    await reopenSetup(db);
  },
  // A operação de exemplo, toda cadastrada: a tela abre na Revisão, com os três setores, os turnos, os itens, os destinos e
  // o convite pendente. A equipe segue como no mundo base.
  exemplo: seedExample,
  // O mesmo exemplo, com o `PENDING_SECTOR` sem nenhum item: a tela abre na etapa Itens com a pendência ("Carga ainda não
  // tem itens."), e a Revisão a repete e trava o Concluir.
  pendencia: async (db, ctx) => {
    await seedExample(db, ctx);
    const id = await findSectorId(db, PENDING_SECTOR);
    if (!id) throw new Error(`setor ${PENDING_SECTOR} não existe`);
    await db.delete(item).where(eq(item.sectorId, id));
  },
  // Volta ao normal: o `resetVariable` já devolveu o mundo base e a configuração concluída. A tela, com a configuração
  // concluída, leva o administrador ao `/admin`.
  concluido: async () => undefined,
};
