import { and, eq, isNotNull, ne } from "drizzle-orm";

import { user } from "@/db/schema/auth";
import { destination, item, shift } from "@/db/schema/catalog";
import {
  handover,
  handoverCorrection,
  handoverItem,
} from "@/db/schema/handovers";
import { invite } from "@/db/schema/invites";
import {
  request,
  requestComment,
  requestItem,
  requestStatusEvent,
} from "@/db/schema/requests";
import { sector } from "@/db/schema/sectors";
import type { Db } from "@/db/types";

import { DEMO_SECTORS } from "./catalog";
import { demoSectorId, demoUuid } from "./ids";
import { type DemoWorldSummary, seedDemoWorld } from "./seed";

// Sem `server-only` de propósito: o script `demo:seed` (Bun, fora do Next) importa este módulo. A rota de reset passa
// por `reset.ts`, que o reexporta com a trava do servidor.

// Um setor de passagem, que só existe dentro da transação: com os operadores "estacionados" nele, os setores velhos
// podem ser apagados sem violar o CHECK `user_operator_needs_sector` (operador sem setor é recusado pelo banco).
const PARKING_SECTOR_ID = demoUuid("sector", "restauracao");

export type RestoreDemoWorldOptions = {
  /** Ver `SeedDemoWorldOptions.visitorPasswordHash`: só o `demo:seed` o passa. */
  visitorPasswordHash?: string;
};

// Apaga os dados da OPERAÇÃO, na ordem das chaves estrangeiras (quase todas RESTRICT): comentários, histórico e itens
// das solicitações, as solicitações; correções, itens e passagens; convites; turnos, itens e destinos; setores.
// NÃO toca em: usuários, sessões, contas de login, passkeys, verificações nem o limite de tentativas (`rate_limit`).
// Quem tem setor o perde aqui: o administrador fica sem setor e o operador vai para o setor de passagem; o `settle…`
// o leva ao primeiro setor do mundo no fim.
async function wipeOperation(tx: Db): Promise<void> {
  await tx.delete(requestComment);
  await tx.delete(requestStatusEvent);
  await tx.delete(requestItem);
  await tx.delete(request);
  await tx.delete(handoverCorrection);
  await tx.delete(handoverItem);
  await tx.delete(handover);
  await tx.delete(invite);
  await tx.delete(shift);
  await tx.delete(item);
  await tx.delete(destination);

  await tx.insert(sector).values({
    id: PARKING_SECTOR_ID,
    name: "Restauração em andamento",
    color: "lilac",
    active: false,
  });
  await tx
    .update(user)
    .set({ sectorId: PARKING_SECTOR_ID })
    .where(and(eq(user.role, "operator"), isNotNull(user.sectorId)));
  await tx
    .update(user)
    .set({ sectorId: null })
    .where(and(eq(user.role, "admin"), isNotNull(user.sectorId)));
  await tx.delete(sector).where(ne(sector.id, PARKING_SECTOR_ID));
}

// Quem sobrou no setor de passagem é operador de fora do mundo (a restauração já pôs os do mundo no setor certo):
// vai para o primeiro setor, e o de passagem some.
async function settleParkedOperators(tx: Db): Promise<void> {
  const home = DEMO_SECTORS[0];
  if (!home) throw new Error("demo: o mundo não tem setores");
  await tx
    .update(user)
    .set({ sectorId: demoSectorId(home.key) })
    .where(eq(user.sectorId, PARKING_SECTOR_ID));
  await tx.delete(sector).where(eq(sector.id, PARKING_SECTOR_ID));
}

/**
 * A restauração completa do mundo da demo, numa transação só (tudo ou nada): apaga a operação, recria o mundo
 * inventado para `now` e deixa as contas como estão. Idempotente: rodar de novo com o mesmo `now` dá o mesmo mundo.
 *
 * - Fica: usuários (os de fora do mundo inventado intactos, menos o setor), sessões, contas de login, passkeys,
 *   verificações e o limite de tentativas.
 * - Os usuários do mundo inventado (e-mail no domínio reservado) voltam ao perfil original por upsert; a senha do
 *   visitante só é regravada quando `visitorPasswordHash` vem (o `demo:seed`), nunca na restauração diária.
 * - Usuário de fora do mundo perde o setor (os setores são recriados); o operador, que não pode ficar sem setor, vai
 *   para o primeiro do mundo.
 */
export async function restoreDemoWorld(
  db: Db,
  now: Date,
  options: RestoreDemoWorldOptions = {},
): Promise<DemoWorldSummary> {
  return db.transaction(async (tx) => {
    await wipeOperation(tx);
    const summary = await seedDemoWorld(tx, {
      now,
      visitorPasswordHash: options.visitorPasswordHash,
    });
    await settleParkedOperators(tx);
    return summary;
  });
}
