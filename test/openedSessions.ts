import { account } from "@/db/schema/auth";
import type { Db } from "@/db/types";
import type { Authz } from "@/features/authz/authz";
import type { Auth } from "@/lib/auth/createAuth";

import { sessionCookieOf } from "./auth";
import { authzOf } from "./authz";
import { insertUser } from "./fixtures";

// Pessoas com senha e sessões abertas de verdade (login pelo Better Auth), para os testes que revogam sessão:
// o cookie devolvido é o que o navegador mandaria.

export const TEST_PASSWORD = "senha-de-teste-7q2k9";

export type TestPerson = { id: string; email: string; authz: Authz };
export type OpenedSession = { id: string; token: string; cookie: string };

// O hash é caro (scrypt): calcule uma vez por arquivo de teste e reaproveite nas contas de todos os testes.
export async function hashTestPassword(auth: Auth): Promise<string> {
  return (await auth.$context).password.hash(TEST_PASSWORD);
}

export async function createPersonWithPassword(
  db: Db,
  input: { sectorId: string; email: string; passwordHash: string },
): Promise<TestPerson> {
  const created = await insertUser(db, {
    role: "operator",
    sectorId: input.sectorId,
    email: input.email,
    profileCompletedAt: new Date(),
  });
  await db.insert(account).values({
    id: `credencial-${created.id}`,
    accountId: created.id,
    providerId: "credential",
    userId: created.id,
    password: input.passwordHash,
  });
  return {
    id: created.id,
    email: input.email,
    authz: authzOf({
      role: "operator",
      userId: created.id,
      sectorId: input.sectorId,
      email: input.email,
    }),
  };
}

// Abre uma sessão pelo login de e-mail e senha, como o navegador faria (o `userAgent` é o do aparelho).
export async function signInPerson(
  auth: Auth,
  person: TestPerson,
  userAgent: string,
): Promise<OpenedSession> {
  const { headers } = await auth.api.signInEmail({
    body: { email: person.email, password: TEST_PASSWORD },
    headers: new Headers({ "user-agent": userAgent }),
    returnHeaders: true,
  });
  const cookie = sessionCookieOf(headers);
  const opened = await auth.api.getSession({
    headers: new Headers({ cookie }),
    query: { disableRefresh: true },
  });
  if (!opened) throw new Error("a sessão não abriu");
  return { id: opened.session.id, token: opened.session.token, cookie };
}
