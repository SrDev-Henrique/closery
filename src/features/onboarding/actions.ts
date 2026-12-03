"use server";

import { redirect } from "next/navigation";

import {
  createDestination,
  renameDestination,
} from "@/features/admin/destinations";
import { resolveUnit } from "@/features/admin/itemOptions";
import { createItem, updateItem } from "@/features/admin/items";
import { type AdminResult, fail } from "@/features/admin/result";
import { runAction } from "@/features/admin/runAction";
import {
  cancelInviteSchema,
  createDestinationSchema,
  createInviteSchema,
  createItemSchema,
  createSectorSchema,
  createShiftSchema,
  renameDestinationSchema,
  renameSectorSchema,
  updateItemSchema,
  updateShiftSchema,
} from "@/features/admin/schemas";
import { createSector, renameSector } from "@/features/admin/sectors";
import type { OverlapWarning } from "@/features/admin/shiftRules";
import { createShift, updateShift } from "@/features/admin/shifts";
import {
  cancelPendingInvite,
  createTeamInvite,
} from "@/features/admin/teamInvites";
import { PROFILE_SETUP_PATH } from "@/features/profile/paths";
import { authEnv } from "@/lib/auth";
import { requireAdmin } from "@/lib/auth/session";

import { completeSetup } from "./completeSetup";
import {
  completeSetupSchema,
  copyBetweenSectorsSchema,
  deleteByIdSchema,
} from "./schemas";
import {
  copyItems,
  copyShifts,
  deleteDestination,
  deleteItem,
  deleteSector,
  deleteShift,
} from "./structure";

// As Server Actions da tela de Configuração (a configuração inicial do primeiro administrador). Cada etapa
// grava direto no banco, sem rascunho, e delega às MESMAS funções de domínio do painel de Administração
// (`src/features/admin/*`): a regra de nome, horário, unidade e cor é uma só. Existem em arquivo próprio
// porque as actions do painel usam o portão padrão, que levaria o administrador de volta para esta tela no
// meio da configuração; aqui o portão aceita a configuração por concluir E o perfil por completar (o
// primeiro administrador ainda não passou pela tela de Configurar perfil, que vem depois).
//
// Revalidação: `revalidate: null`. A tela é nova e fica fora de `(app)`, e o dado dela vem do servidor a cada
// requisição (nada em cache): depois de cada `ok` o cliente chama `router.refresh()`. Só `completeSetupAction`
// revalida (`/(app)`, que a conclusão muda: o painel e o Início deixam de redirecionar o administrador).
//
// Excluir e copiar só valem enquanto a configuração não foi concluída (o domínio recusa com
// `SETUP_COMPLETED`); depois disso o administrador usa Desativar no painel.

// Setores

export async function createSectorAction(
  input: unknown,
): Promise<AdminResult<{ id: string }>> {
  const actor = await requireAdmin({
    allowIncompleteProfile: true,
    allowIncompleteSetup: true,
  });
  return runAction({
    actor,
    schema: createSectorSchema,
    input,
    revalidate: null,
    run: ({ db, input: data }) => createSector(db, data),
  });
}

// Nome e cor.
export async function updateSectorAction(input: unknown): Promise<AdminResult> {
  const actor = await requireAdmin({
    allowIncompleteProfile: true,
    allowIncompleteSetup: true,
  });
  return runAction({
    actor,
    schema: renameSectorSchema,
    input,
    revalidate: null,
    run: ({ db, input: data }) => renameSector(db, data),
  });
}

export async function deleteSectorAction(input: unknown): Promise<AdminResult> {
  const actor = await requireAdmin({
    allowIncompleteProfile: true,
    allowIncompleteSetup: true,
  });
  return runAction({
    actor,
    schema: deleteByIdSchema,
    input,
    revalidate: null,
    run: ({ db, now, input: data }) => deleteSector(db, data, now),
  });
}

// Turnos

export async function createShiftAction(
  input: unknown,
): Promise<AdminResult<{ id: string; warnings: OverlapWarning[] }>> {
  const actor = await requireAdmin({
    allowIncompleteProfile: true,
    allowIncompleteSetup: true,
  });
  return runAction({
    actor,
    schema: createShiftSchema,
    input,
    revalidate: null,
    run: ({ db, input: data }) => createShift(db, data),
  });
}

export async function updateShiftAction(
  input: unknown,
): Promise<AdminResult<{ warnings: OverlapWarning[] }>> {
  const actor = await requireAdmin({
    allowIncompleteProfile: true,
    allowIncompleteSetup: true,
  });
  return runAction({
    actor,
    schema: updateShiftSchema,
    input,
    revalidate: null,
    run: ({ db, input: data }) => updateShift(db, data),
  });
}

export async function deleteShiftAction(input: unknown): Promise<AdminResult> {
  const actor = await requireAdmin({
    allowIncompleteProfile: true,
    allowIncompleteSetup: true,
  });
  return runAction({
    actor,
    schema: deleteByIdSchema,
    input,
    revalidate: null,
    run: ({ db, input: data }) => deleteShift(db, data),
  });
}

// Copia os turnos de um setor para outro que ainda não tem nenhum. Devolve quantos (o "N turnos copiados.").
export async function copyShiftsAction(
  input: unknown,
): Promise<AdminResult<{ count: number }>> {
  const actor = await requireAdmin({
    allowIncompleteProfile: true,
    allowIncompleteSetup: true,
  });
  return runAction({
    actor,
    schema: copyBetweenSectorsSchema,
    input,
    revalidate: null,
    run: ({ db, input: data }) => copyShifts(db, data),
  });
}

// Itens

export async function createItemAction(
  input: unknown,
): Promise<AdminResult<{ id: string }>> {
  const actor = await requireAdmin({
    allowIncompleteProfile: true,
    allowIncompleteSetup: true,
  });
  return runAction({
    actor,
    schema: createItemSchema,
    input,
    revalidate: null,
    run: async ({ db, input: data }) => {
      // O schema já recusa unidade inválida; isto mantém a action segura sozinha.
      const unit = resolveUnit(data.unitChoice, data.unitOther);
      if (!unit.ok) {
        return fail("INVALID_INPUT", unit.message, {
          [unit.field]: unit.message,
        });
      }
      return createItem(db, {
        sectorId: data.sectorId,
        name: data.name,
        unit: unit.unit,
        kind: data.kind,
      });
    },
  });
}

export async function updateItemAction(input: unknown): Promise<AdminResult> {
  const actor = await requireAdmin({
    allowIncompleteProfile: true,
    allowIncompleteSetup: true,
  });
  return runAction({
    actor,
    schema: updateItemSchema,
    input,
    revalidate: null,
    run: async ({ db, input: data }) => {
      const unit = resolveUnit(data.unitChoice, data.unitOther);
      if (!unit.ok) {
        return fail("INVALID_INPUT", unit.message, {
          [unit.field]: unit.message,
        });
      }
      return updateItem(db, {
        id: data.id,
        name: data.name,
        unit: unit.unit,
        kind: data.kind,
      });
    },
  });
}

export async function deleteItemAction(input: unknown): Promise<AdminResult> {
  const actor = await requireAdmin({
    allowIncompleteProfile: true,
    allowIncompleteSetup: true,
  });
  return runAction({
    actor,
    schema: deleteByIdSchema,
    input,
    revalidate: null,
    run: ({ db, input: data }) => deleteItem(db, data),
  });
}

// Copia os itens de um setor para outro que ainda não tem nenhum. Devolve quantos.
export async function copyItemsAction(
  input: unknown,
): Promise<AdminResult<{ count: number }>> {
  const actor = await requireAdmin({
    allowIncompleteProfile: true,
    allowIncompleteSetup: true,
  });
  return runAction({
    actor,
    schema: copyBetweenSectorsSchema,
    input,
    revalidate: null,
    run: ({ db, input: data }) => copyItems(db, data),
  });
}

// Destinos

export async function createDestinationAction(
  input: unknown,
): Promise<AdminResult<{ id: string }>> {
  const actor = await requireAdmin({
    allowIncompleteProfile: true,
    allowIncompleteSetup: true,
  });
  return runAction({
    actor,
    schema: createDestinationSchema,
    input,
    revalidate: null,
    run: ({ db, input: data }) => createDestination(db, data),
  });
}

export async function updateDestinationAction(
  input: unknown,
): Promise<AdminResult> {
  const actor = await requireAdmin({
    allowIncompleteProfile: true,
    allowIncompleteSetup: true,
  });
  return runAction({
    actor,
    schema: renameDestinationSchema,
    input,
    revalidate: null,
    run: ({ db, input: data }) => renameDestination(db, data),
  });
}

export async function deleteDestinationAction(
  input: unknown,
): Promise<AdminResult> {
  const actor = await requireAdmin({
    allowIncompleteProfile: true,
    allowIncompleteSetup: true,
  });
  return runAction({
    actor,
    schema: deleteByIdSchema,
    input,
    revalidate: null,
    run: ({ db, input: data }) => deleteDestination(db, data),
  });
}

// Convites. O link nasce aqui e volta uma vez só: o banco guarda apenas o hash do token.

export async function createInviteAction(
  input: unknown,
): Promise<AdminResult<{ id: string; url: string; expiresAt: Date }>> {
  const actor = await requireAdmin({
    allowIncompleteProfile: true,
    allowIncompleteSetup: true,
  });
  return runAction({
    actor,
    schema: createInviteSchema,
    input,
    revalidate: null,
    run: ({ db, now, actor: current, input: data }) =>
      createTeamInvite(db, {
        actorId: current.userId,
        inviteeLabel: data.inviteeLabel,
        role: data.role,
        sectorId: data.sectorId,
        baseURL: authEnv.baseURL,
        now,
      }),
  });
}

export async function cancelInviteAction(input: unknown): Promise<AdminResult> {
  const actor = await requireAdmin({
    allowIncompleteProfile: true,
    allowIncompleteSetup: true,
  });
  return runAction({
    actor,
    schema: cancelInviteSchema,
    input,
    revalidate: null,
    run: ({ db, now, input: data }) =>
      cancelPendingInvite(db, { id: data.id }, now),
  });
}

// Concluir: revalida tudo no servidor, grava `setup_completed_at` uma vez e leva ao Configurar perfil (ou ao
// Início, se o perfil já está completo). O `redirect` fica fora de qualquer try/catch (é uma exceção que o
// Next trata); com falha (pendência, erro interno) devolve o resultado e a tela mostra a mensagem. Uma segunda
// chamada (duas abas, clique duplo) também termina no redirect, sem regravar a data.
export async function completeSetupAction(): Promise<AdminResult> {
  const actor = await requireAdmin({
    allowIncompleteProfile: true,
    allowIncompleteSetup: true,
  });
  const result = await runAction({
    actor,
    schema: completeSetupSchema,
    input: {},
    revalidate: "/(app)",
    run: ({ db, now }) => completeSetup(db, now),
  });
  if (!result.ok) return result;
  redirect(actor.profileCompleted === false ? PROFILE_SETUP_PATH : "/");
}
