import { APIError } from "better-auth/api";
import { count, sql } from "drizzle-orm";

import { user } from "@/db/schema/auth";
import type { Db } from "@/db/types";

import { DEMO_EMAIL_DOMAIN, DEMO_MAX_ACCOUNTS, isDemoEmail } from "./constants";

// O cadastro aberto da demonstração. É o corpo do ramo `isDemoMode()` do `databaseHooks.user.create.before` da
// `createAuth`: o hook continua o portão único do cadastro (e-mail, Google, Facebook), e a demo só troca o que
// ele exige. Sem convite: a conta nova é administradora e sem setor (vê a operação inteira do mundo inventado).
// Sem módulo `server-only` de propósito, como `inviteQueries`: a `createAuth` também roda em scripts e testes.

// Códigos do Better Auth (o mapa de mensagens de tela é `AUTH_ERROR_MESSAGES`, em `lib/auth/errors.ts`).
export const DEMO_EMAIL_RESERVED_CODE = "SIGNUP_DEMO_EMAIL_RESERVED";
export const DEMO_LIMIT_CODE = "SIGNUP_DEMO_LIMIT";

export const DEMO_EMAIL_RESERVED_MESSAGE =
  "Este e-mail é reservado à demonstração. Use outro e-mail.";
export const DEMO_LIMIT_MESSAGE =
  "O limite de contas da demonstração foi atingido.";

function emailReservedError(): APIError {
  return new APIError("FORBIDDEN", {
    message: DEMO_EMAIL_RESERVED_MESSAGE,
    code: DEMO_EMAIL_RESERVED_CODE,
  });
}

function accountLimitError(): APIError {
  return new APIError("FORBIDDEN", {
    message: DEMO_LIMIT_MESSAGE,
    code: DEMO_LIMIT_CODE,
  });
}

// Quantas contas existem fora do domínio reservado (a conta dos funcionários inventados e a do visitante não
// contam). Os e-mails do Better Auth são gravados em minúsculas; o `lower` guarda a mesma regra de `isDemoEmail`.
async function countOpenAccounts(db: Db): Promise<number> {
  const [row] = await db
    .select({ value: count() })
    .from(user)
    .where(sql`lower(${user.email}) not like ${`%@${DEMO_EMAIL_DOMAIN}`}`);
  return row?.value ?? 0;
}

// Recusa o e-mail do domínio reservado (ninguém se cadastra como um funcionário inventado nem como o visitante)
// e o cadastro que passaria do teto de contas. Papel e setor vêm daqui, nunca do que chegou no cadastro. O teto
// é brando: duas contas criadas no mesmo instante podem passar as duas do último lugar.
export async function demoSignupData<T extends { email: string }>(
  db: Db,
  newUser: T,
): Promise<T & { role: "admin"; sectorId: null }> {
  if (isDemoEmail(newUser.email)) throw emailReservedError();
  if ((await countOpenAccounts(db)) >= DEMO_MAX_ACCOUNTS) {
    throw accountLimitError();
  }
  return { ...newUser, role: "admin", sectorId: null };
}
