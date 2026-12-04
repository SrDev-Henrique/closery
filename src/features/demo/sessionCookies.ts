import "server-only";

import { parseSetCookieHeader, toCookieOptions } from "better-auth/cookies";
import { cookies } from "next/headers";

// Repassa ao `cookies()` do Next os `set-cookie` de uma resposta do Better Auth (o `headers` que
// `auth.api.signInEmail({ returnHeaders: true })` devolve). É o que o plugin `nextCookies()` faz, e o projeto o
// deixa de fora (`createAuth.ts`, T7): o único `auth.api.sign*` em Server Action é o do visitante da demo, e só
// ele passa por aqui. O `parseSetCookieHeader` já decodifica o valor (o `cookies().set` do Next o codifica de
// novo ao gravar). Só roda dentro de uma Server Action ou route handler (o Next recusa gravar cookie em Server
// Component).
export async function forwardAuthCookies(responseHeaders: Headers): Promise<{
  names: string[];
}> {
  const setCookie = responseHeaders.get("set-cookie");
  if (!setCookie) return { names: [] };

  const jar = await cookies();
  const names: string[] = [];
  for (const [name, attributes] of parseSetCookieHeader(setCookie)) {
    if (!name) continue;
    jar.set(name, attributes.value, toCookieOptions(attributes));
    names.push(name);
  }
  return { names };
}
