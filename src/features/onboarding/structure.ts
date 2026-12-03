import "server-only";

import { and, asc, count, eq, isNull } from "drizzle-orm";

import { destination, item, shift } from "@/db/schema/catalog";
import { invite } from "@/db/schema/invites";
import { sector } from "@/db/schema/sectors";
import type { Db } from "@/db/types";
import { isForeignKeyViolation } from "@/features/admin/dbErrors";
import {
  notFoundMessage,
  SECTOR_INACTIVE_MESSAGE,
  sectorBlockedMessage,
} from "@/features/admin/messages";
import {
  type AdminFailure,
  type AdminResult,
  fail,
  ok,
} from "@/features/admin/result";
import { activePeopleSql, pendingInvitesSql } from "@/features/admin/sectors";

import {
  copySourceEmptyMessage,
  copyTargetNotEmptyMessage,
  inUseMessage,
  SAME_SECTOR_MESSAGE,
  SETUP_COMPLETED_MESSAGE,
} from "./messages";
import { lockSetupState } from "./setupState";

// As ações que só existem durante a configuração inicial: excluir de verdade (DELETE) e copiar turnos e
// itens entre setores. Cada uma trava o estado da configuração (`lockSetupState`) e recusa com
// `SETUP_COMPLETED` quando ela já foi concluída: depois disso o histórico pode referenciar o registro, e o
// caminho é Desativar, na Administração.

function setupCompleted(): AdminFailure {
  return fail("SETUP_COMPLETED", SETUP_COMPLETED_MESSAGE);
}

// O DELETE bateu numa chave estrangeira (algo já usa o registro): falha tratada, nada foi excluído (a
// transação inteira desfez). Qualquer outro erro sobe para o runner, que o registra e devolve INTERNAL.
function failIfReferenced(
  error: unknown,
  entity: "setor" | "turno" | "item" | "destino",
): AdminFailure {
  if (isForeignKeyViolation(error)) return fail("IN_USE", inUseMessage(entity));
  throw error;
}

/**
 * Exclui o setor e, junto, os turnos e itens dele (a tela avisa antes, com as contagens). Recusa se o setor
 * tem pessoa ativa ou convite pendente (`SECTOR_IN_USE`, a mesma regra de desativar). Os convites dele que
 * nunca foram aceitos e já não valem (cancelados ou vencidos) saem junto: sem isso quem cancelou o convite do
 * setor não conseguiria mais excluí-lo (a chave estrangeira do convite barra o DELETE). O que ainda tem
 * referência (passagem, solicitação, pessoa desativada) derruba o DELETE na chave estrangeira: `IN_USE`.
 */
export async function deleteSector(
  db: Db,
  input: { id: string },
  now: Date,
): Promise<AdminResult> {
  try {
    return await db.transaction(async (tx) => {
      if ((await lockSetupState(tx, "share")) !== null) return setupCompleted();

      // O FOR UPDATE do setor serializa com quem cria turno, item ou convite nele (FOR SHARE): o que a
      // contagem abaixo vê é o que vale até o COMMIT.
      const [current] = await tx
        .select({ id: sector.id })
        .from(sector)
        .where(eq(sector.id, input.id))
        .for("update");
      if (!current) return fail("NOT_FOUND", notFoundMessage("setor"));

      const [counts] = await tx
        .select({
          people: activePeopleSql(),
          invites: pendingInvitesSql(now),
        })
        .from(sector)
        .where(eq(sector.id, input.id));
      const people = counts?.people ?? 0;
      const invites = counts?.invites ?? 0;
      if (people > 0 || invites > 0) {
        return fail("SECTOR_IN_USE", sectorBlockedMessage(people, invites));
      }

      // Sem pendente (acima), todo convite não usado que sobra é cancelado ou vencido.
      await tx
        .delete(invite)
        .where(and(eq(invite.sectorId, input.id), isNull(invite.usedAt)));
      await tx.delete(shift).where(eq(shift.sectorId, input.id));
      await tx.delete(item).where(eq(item.sectorId, input.id));
      await tx.delete(sector).where(eq(sector.id, input.id));
      return ok();
    });
  } catch (error) {
    return failIfReferenced(error, "setor");
  }
}

export async function deleteShift(
  db: Db,
  input: { id: string },
): Promise<AdminResult> {
  try {
    return await db.transaction(async (tx) => {
      if ((await lockSetupState(tx, "share")) !== null) return setupCompleted();
      const deleted = await tx
        .delete(shift)
        .where(eq(shift.id, input.id))
        .returning({ id: shift.id });
      if (deleted.length === 0) {
        return fail("NOT_FOUND", notFoundMessage("turno"));
      }
      return ok();
    });
  } catch (error) {
    return failIfReferenced(error, "turno");
  }
}

export async function deleteItem(
  db: Db,
  input: { id: string },
): Promise<AdminResult> {
  try {
    return await db.transaction(async (tx) => {
      if ((await lockSetupState(tx, "share")) !== null) return setupCompleted();
      const deleted = await tx
        .delete(item)
        .where(eq(item.id, input.id))
        .returning({ id: item.id });
      if (deleted.length === 0) {
        return fail("NOT_FOUND", notFoundMessage("item"));
      }
      return ok();
    });
  } catch (error) {
    return failIfReferenced(error, "item");
  }
}

export async function deleteDestination(
  db: Db,
  input: { id: string },
): Promise<AdminResult> {
  try {
    return await db.transaction(async (tx) => {
      if ((await lockSetupState(tx, "share")) !== null) return setupCompleted();
      const deleted = await tx
        .delete(destination)
        .where(eq(destination.id, input.id))
        .returning({ id: destination.id });
      if (deleted.length === 0) {
        return fail("NOT_FOUND", notFoundMessage("destino"));
      }
      return ok();
    });
  } catch (error) {
    return failIfReferenced(error, "destino");
  }
}

type CopyInput = { fromSectorId: string; toSectorId: string };

// Os dois setores da cópia, com o de destino TRAVADO (FOR UPDATE): quem cria turno ou item nele (FOR SHARE)
// espera a cópia terminar, e a contagem de "setor sem nenhum" vale até o COMMIT. A origem é só lida. Os dois
// precisam existir e estar ativos (setor inativo é só leitura).
async function lockCopyPair(
  tx: Db,
  input: CopyInput,
): Promise<
  | { ok: true; source: { name: string }; target: { name: string } }
  | { ok: false; failure: AdminFailure }
> {
  if (input.fromSectorId === input.toSectorId) {
    return {
      ok: false,
      failure: fail("INVALID_INPUT", SAME_SECTOR_MESSAGE, {
        fromSectorId: SAME_SECTOR_MESSAGE,
      }),
    };
  }
  const [target] = await tx
    .select({ name: sector.name, active: sector.active })
    .from(sector)
    .where(eq(sector.id, input.toSectorId))
    .for("update");
  const [source] = await tx
    .select({ name: sector.name, active: sector.active })
    .from(sector)
    .where(eq(sector.id, input.fromSectorId));
  if (!target || !source) {
    return {
      ok: false,
      failure: fail("NOT_FOUND", notFoundMessage("setor")),
    };
  }
  if (!target.active || !source.active) {
    return {
      ok: false,
      failure: fail("SECTOR_INACTIVE", SECTOR_INACTIVE_MESSAGE),
    };
  }
  return { ok: true, source, target };
}

/**
 * Copia os turnos ativos de um setor para outro que ainda não tem nenhum (nome, início e fim; a mesma ordem
 * da lista). Devolve quantos foram copiados. Tudo numa transação: ou entram todos, ou nenhum. Recusa com
 * `COPY_UNAVAILABLE` se o destino já tem turno (de qualquer estado) ou se a origem não tem o que copiar.
 */
export async function copyShifts(
  db: Db,
  input: CopyInput,
): Promise<AdminResult<{ count: number }>> {
  return db.transaction(async (tx) => {
    if ((await lockSetupState(tx, "share")) !== null) return setupCompleted();
    const pair = await lockCopyPair(tx, input);
    if (!pair.ok) return pair.failure;

    const [existing] = await tx
      .select({ total: count() })
      .from(shift)
      .where(eq(shift.sectorId, input.toSectorId));
    if ((existing?.total ?? 0) > 0) {
      return fail(
        "COPY_UNAVAILABLE",
        copyTargetNotEmptyMessage("turnos", pair.target.name),
      );
    }

    const rows = await tx
      .select({
        name: shift.name,
        startsAt: shift.startsAt,
        endsAt: shift.endsAt,
      })
      .from(shift)
      .where(
        and(eq(shift.sectorId, input.fromSectorId), eq(shift.active, true)),
      )
      .orderBy(asc(shift.sortOrder), asc(shift.createdAt), asc(shift.id));
    if (rows.length === 0) {
      return fail(
        "COPY_UNAVAILABLE",
        copySourceEmptyMessage("turnos", pair.source.name),
      );
    }

    await tx.insert(shift).values(
      rows.map((row, index) => ({
        sectorId: input.toSectorId,
        name: row.name,
        startsAt: row.startsAt,
        endsAt: row.endsAt,
        sortOrder: index + 1,
      })),
    );
    return ok({ count: rows.length });
  });
}

/** Como `copyShifts`, para os itens ativos (nome, unidade e tipo). */
export async function copyItems(
  db: Db,
  input: CopyInput,
): Promise<AdminResult<{ count: number }>> {
  return db.transaction(async (tx) => {
    if ((await lockSetupState(tx, "share")) !== null) return setupCompleted();
    const pair = await lockCopyPair(tx, input);
    if (!pair.ok) return pair.failure;

    const [existing] = await tx
      .select({ total: count() })
      .from(item)
      .where(eq(item.sectorId, input.toSectorId));
    if ((existing?.total ?? 0) > 0) {
      return fail(
        "COPY_UNAVAILABLE",
        copyTargetNotEmptyMessage("itens", pair.target.name),
      );
    }

    const rows = await tx
      .select({ name: item.name, unit: item.unit, kind: item.kind })
      .from(item)
      .where(and(eq(item.sectorId, input.fromSectorId), eq(item.active, true)))
      .orderBy(asc(item.sortOrder), asc(item.createdAt), asc(item.id));
    if (rows.length === 0) {
      return fail(
        "COPY_UNAVAILABLE",
        copySourceEmptyMessage("itens", pair.source.name),
      );
    }

    await tx.insert(item).values(
      rows.map((row, index) => ({
        sectorId: input.toSectorId,
        name: row.name,
        unit: row.unit,
        kind: row.kind,
        sortOrder: index + 1,
      })),
    );
    return ok({ count: rows.length });
  });
}
