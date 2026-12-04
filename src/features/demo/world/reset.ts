import "server-only";

import type { Db } from "@/db/types";

// STUB (o PR do modo demo): a fase DM-A troca este corpo pela restauração real. A assinatura é o contrato com
// a rota de reset: devolve só os dados da OPERAÇÃO ao mundo inventado e mantém as contas (usuários, sessões,
// contas de login, passkeys) como estão.
export async function resetDemoWorld(_db: Db, _now: Date): Promise<void> {
  throw new Error("resetDemoWorld: ainda não implementado");
}
