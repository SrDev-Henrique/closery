import "server-only";

import { cookies, headers } from "next/headers";

import { DEMO_TOUR_COOKIE } from "./constants";

// O tour do Onboarding da demonstração roda a cada login de administrador. O cookie `DEMO_TOUR_COOKIE` guarda o
// id da SESSÃO em que a pessoa já concluiu ou pulou o tour: login novo abre uma sessão nova (id novo), o cookie
// deixa de bater e o tour volta. Cookie de sessão do navegador (sem expiração própria), httpOnly e só do
// servidor. É UX, não permissão: apagar o cookie só mostra o tour de novo. Quem decide o redirecionamento é o
// portão de página (`requireUser`, em `lib/auth/session.ts`); aqui ficam as peças.

// Pendente = há sessão e o cookie não é o id dela (ausente, de outra sessão ou lixo).
export function isTourPending(
  sessionId: string | null,
  cookieValue: string | undefined,
): boolean {
  return sessionId !== null && cookieValue !== sessionId;
}

// Sem `maxAge` nem `expires` (cookie de sessão do navegador). SameSite=Lax: o tour nunca é um fluxo de OAuth, mas
// Lax é o mesmo do cookie de sessão e do convite.
export function tourCookieOptions(isProduction: boolean): {
  httpOnly: true;
  sameSite: "lax";
  secure: boolean;
  path: "/";
} {
  return { httpOnly: true, sameSite: "lax", secure: isProduction, path: "/" };
}

export async function readTourCookie(): Promise<string | undefined> {
  return (await cookies()).get(DEMO_TOUR_COOKIE)?.value;
}

// Só Server Action e route handler gravam cookie (o Next recusa em Server Component).
export async function writeTourCookie(sessionId: string): Promise<void> {
  (await cookies()).set(
    DEMO_TOUR_COOKIE,
    sessionId,
    tourCookieOptions(process.env.NODE_ENV === "production"),
  );
}

// O portão de página não redireciona Server Action: ela roda em cima de uma página já aberta (a pessoa mexe numa
// aba velha, ou o próprio tour grava o cookie por uma), e mandá-la ao tour no meio de uma gravação seria
// confusão. O cliente do Next marca a chamada com o cabeçalho `next-action`.
export async function isServerActionRequest(): Promise<boolean> {
  return (await headers()).has("next-action");
}
