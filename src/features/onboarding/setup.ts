import "server-only";

import { cache } from "react";

import { db } from "@/db";

import { readSetupCompletedAt } from "./setupState";

// Quando o primeiro administrador concluiu a configuração inicial (nulo = ainda não). Memoizado por
// requisição, como `getAuthz`: o portão (`requireUser`/`requireAdmin`), a página e a sidebar leem o mesmo
// valor sem repetir a consulta. Dado de requisição: chame dentro de <Suspense> (Cache Components) e nunca
// de função "use cache". Linha ausente vale "não concluída".
export const getSetupCompletedAt: () => Promise<Date | null> = cache(() =>
  readSetupCompletedAt(db),
);

export async function isSetupComplete(): Promise<boolean> {
  return (await getSetupCompletedAt()) !== null;
}
