"use server";

import { headers } from "next/headers";

import { db } from "@/db";
import { type AdminResult, fail, ok } from "@/features/admin/result";
import { auth } from "@/lib/auth";
import { logServerError } from "@/lib/logServerError";

import {
  DEMO_HOME_PATH,
  DEMO_VISITOR_EMAIL,
  DEMO_VISITOR_PASSWORD_ENV,
} from "./constants";
import { isDemoMode } from "./demoMode";
import { VISITOR_UNAVAILABLE_MESSAGE } from "./messages";
import { forwardAuthCookies } from "./sessionCookies";
import { clientBucketOf, takeVisitorLoginSlot } from "./visitorRateLimit";

// "Entrar como visitante" da demonstração: abre a sessão da conta fixa `DEMO_VISITOR_EMAIL` sem a pessoa digitar
// nada. A senha vive só no ambiente do servidor (`DEMO_VISITOR_PASSWORD`) e nunca sai daqui: nem no retorno, nem
// em prop, nem em log. Ação pública (quem chama ainda não tem sessão), como a do convite: por isso o guarda é o
// modo demo, a PRIMEIRA instrução, e o limite de tentativas é nosso (`visitorRateLimit.ts`, 10 por minuto por
// IP). Falha de qualquer tipo devolve a mesma mensagem genérica.
//
// A sessão vira cookie à mão (`forwardAuthCookies`), porque o projeto não usa o plugin `nextCookies()`
// (`createAuth.ts`). O `signInEmail` não recebe cabeçalho nenhum da requisição (nem `cookie`, nem IP, nem
// navegador): sem contexto de requisição o Better Auth não confere origem, e a conferência de origem de uma
// Server Action é a do próprio Next.
export async function signInAsVisitorAction(): Promise<
  AdminResult<{ destination: string }>
> {
  if (!isDemoMode()) return fail("FORBIDDEN", VISITOR_UNAVAILABLE_MESSAGE);

  try {
    const requestHeaders = await headers();
    const bucket = clientBucketOf(requestHeaders.get("x-forwarded-for"));
    if (!(await takeVisitorLoginSlot(db, bucket, Date.now()))) {
      return fail("FORBIDDEN", VISITOR_UNAVAILABLE_MESSAGE);
    }

    const password = process.env[DEMO_VISITOR_PASSWORD_ENV];
    if (!password) {
      logServerError(null, "demo-visitor:sem-senha");
      return fail("INTERNAL", VISITOR_UNAVAILABLE_MESSAGE);
    }

    // Nenhum cabeçalho da requisição vai ao `signInEmail`: a conta do visitante é COMPARTILHADA, e a sessão
    // guarda o IP e o navegador de quem a abriu (`list-sessions` os devolveria a todo visitante). O limite de
    // tentativas já leu o IP acima, por conta própria.
    const { headers: responseHeaders } = await auth.api.signInEmail({
      body: { email: DEMO_VISITOR_EMAIL, password },
      headers: new Headers(),
      returnHeaders: true,
    });
    const { names } = await forwardAuthCookies(responseHeaders);
    // Sem cookie de sessão de volta não houve login: não finge que houve.
    if (names.length === 0) {
      logServerError(null, "demo-visitor:sem-cookie");
      return fail("INTERNAL", VISITOR_UNAVAILABLE_MESSAGE);
    }
    return ok({ destination: DEMO_HOME_PATH });
  } catch (error) {
    // Conta sumida, desativada, senha trocada, banco fora: o log leva só classe e código, nunca a mensagem.
    logServerError(error, "demo-visitor");
    return fail("INTERNAL", VISITOR_UNAVAILABLE_MESSAGE);
  }
}
