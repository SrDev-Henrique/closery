// O mundo dos testes dos estados de cadastro e da Conta: o banco (PGlite) com o mundo base e as quatro pessoas
// inseridas direto (o visual:people as cadastra pela API no ambiente de verdade), e o retrato do banco por
// CHAVE NATURAL (nome, e-mail, setor), sem ids: um turno, item ou destino que o `resetVariable` recria ganha id
// novo, e "o banco ficou igual" quer dizer as mesmas linhas, não os mesmos uuids.
import { passkey, user } from "@/db/schema/auth";
import { destination, item, shift } from "@/db/schema/catalog";
import { handover } from "@/db/schema/handovers";
import { invite } from "@/db/schema/invites";
import { operationSettings } from "@/db/schema/operation";
import { request } from "@/db/schema/requests";
import { sector } from "@/db/schema/sectors";

import {
  type PersonKey,
  seedBase,
  type WorldFile,
} from "../../scripts/visual/seed/world";
import { VISUAL_PEOPLE } from "../../scripts/visual/vocabulary.mjs";
import type { TestDb } from "../db";
import { insertUser } from "../fixtures";

// 12:00 de uma sexta em São Paulo: o turno sugerido é o Turno 1 de hoje (fim às 14:00).
export const NOW = new Date("2026-11-27T15:00:00Z");

/** O mundo base e as quatro pessoas (a Ana admin sem setor, os operadores no ULD). */
export async function setupWorld(db: TestDb): Promise<WorldFile> {
  const world = await seedBase(db);
  for (const key of Object.keys(VISUAL_PEOPLE) as PersonKey[]) {
    const person = VISUAL_PEOPLE[key];
    await insertUser(db, {
      role: person.role,
      sectorId: person.role === "admin" ? null : (world.sectors.ULD ?? null),
      name: person.name,
      email: person.email,
    });
  }
  return world;
}

function sorted(lines: string[]): string[] {
  return [...lines].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

/**
 * O banco por chave natural, uma lista de linhas ordenadas por tabela. O convite conta só se está usado e se
 * está cancelado (o instante do cancelamento é o relógio de quem rodou, e o token muda a cada `seedBase`).
 */
export async function worldSnapshot(db: TestDb) {
  const sectors = await db.select().from(sector);
  const sectorName = new Map(sectors.map((row) => [row.id, row.name]));
  const shifts = await db.select().from(shift);
  const shiftName = new Map(shifts.map((row) => [row.id, row.name]));
  const users = await db.select().from(user);
  const userEmail = new Map(users.map((row) => [row.id, row.email]));
  const destinations = await db.select().from(destination);
  const destinationName = new Map(
    destinations.map((row) => [row.id, row.name]),
  );

  return {
    sectors: sorted(
      sectors.map((row) => `${row.name}|${row.color}|${row.active}`),
    ),
    shifts: sorted(
      shifts.map(
        (row) =>
          `${sectorName.get(row.sectorId)}|${row.name}|${row.startsAt}|${row.endsAt}|${row.sortOrder}|${row.active}|${row.createdAt.toISOString()}`,
      ),
    ),
    items: sorted(
      (await db.select().from(item)).map(
        (row) =>
          `${sectorName.get(row.sectorId)}|${row.name}|${row.unit}|${row.kind}|${row.sortOrder}|${row.active}`,
      ),
    ),
    destinations: sorted(
      destinations.map((row) => `${row.name}|${row.active}`),
    ),
    users: sorted(
      users.map(
        (row) =>
          `${row.email}|${row.name}|${row.role}|${row.sectorId ? sectorName.get(row.sectorId) : ""}|${row.deactivatedAt?.toISOString() ?? ""}|${row.avatarFace ?? ""}|${row.avatarBg ?? ""}|${row.profileCompletedAt?.toISOString() ?? ""}`,
      ),
    ),
    invites: sorted(
      (await db.select().from(invite)).map(
        (row) =>
          `${row.role}|${row.sectorId ? sectorName.get(row.sectorId) : ""}|${row.inviteeLabel ?? ""}|usado:${row.usedAt !== null}|cancelado:${row.cancelledAt !== null}`,
      ),
    ),
    passkeys: await db.$count(passkey),
    // A configuração inicial da operação: o instante em que foi concluída, ou vazio (por concluir ou sem a linha).
    setup: (await db.select().from(operationSettings)).map(
      (row) => row.setupCompletedAt?.toISOString() ?? "",
    ),
    handovers: sorted(
      (await db.select().from(handover)).map(
        (row) =>
          `${sectorName.get(row.sectorId)}|${shiftName.get(row.shiftId)}|${row.operationalDate}|${row.status}|${row.deliveredBy ? userEmail.get(row.deliveredBy) : ""}`,
      ),
    ),
    requests: sorted(
      (await db.select().from(request)).map(
        (row) =>
          `${sectorName.get(row.sectorId)}|${row.destinationId ? destinationName.get(row.destinationId) : row.destinationOther}|${row.description}|${row.status}|${row.createdAt.toISOString()}`,
      ),
    ),
  };
}
