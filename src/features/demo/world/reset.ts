import "server-only";

import type { Db } from "@/db/types";

import { restoreDemoWorld } from "./restore";

// A assinatura é o contrato com a rota de reset (o cron diário): devolve só os dados da OPERAÇÃO ao mundo inventado
// (passagens, solicitações, cadastros, convites) e mantém as contas (usuários, sessões, contas de login, passkeys).
// O trabalho mora em `restore.ts`, sem `server-only`, para o script `demo:seed` rodar a mesma restauração fora do Next.
export async function resetDemoWorld(db: Db, now: Date): Promise<void> {
  await restoreDemoWorld(db, now);
}
