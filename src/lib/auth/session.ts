import "server-only";

import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { type Authz, isAdmin, toAuthz } from "@/features/authz/authz";
import { isDemoMode } from "@/features/demo/demoMode";
import {
  isServerActionRequest,
  isTourPending,
  readTourCookie,
} from "@/features/demo/tour";
import { SETUP_PATH } from "@/features/onboarding/paths";
import { isSetupComplete } from "@/features/onboarding/setup";
import { PROFILE_SETUP_PATH } from "@/features/profile/paths";
import { auth } from "@/lib/auth";

// Quem está logado e em qual sessão. O id da sessão só serve ao tour da demonstração e fica FORA do `Authz`
// (que continua sendo "quem é a pessoa"): é a mesma leitura do banco, uma vez por requisição.
type SessionContext = { authz: Authz | null; sessionId: string | null };

// Lê a sessão fresca do banco (sem cookieCache: desativar vale na hora) e
// memoiza por requisição. Chame sempre dentro de <Suspense> (Cache Components);
// nunca de função "use cache".
// `disableRefresh`: o render só lê. Sem isso o Better Auth estenderia
// `expiresAt` no banco e descartaria o Set-Cookie (RSC), e o cookie nunca seria
// renovado. A renovação (banco + cookie) é do SessionKeepAlive, via HTTP.
const getSessionContext: () => Promise<SessionContext> = cache(async () => {
  const session = await auth.api.getSession({
    headers: await headers(),
    query: { disableRefresh: true },
  });
  const authz = toAuthz(session?.user);
  // Pessoa inválida (desativada, papel desconhecido) não tem sessão para ninguém. O `?.` do `session.session` é
  // para quem lê só o usuário (testes que trocam o `getSession` por `{ user }`): o id vira nulo, não um erro.
  return { authz, sessionId: authz ? (session?.session?.id ?? null) : null };
});

export async function getAuthz(): Promise<Authz | null> {
  return (await getSessionContext()).authz;
}

// O id da sessão atual (nulo sem sessão válida). Só o tour da demonstração o usa.
export async function getSessionId(): Promise<string | null> {
  return (await getSessionContext()).sessionId;
}

export type SessionGateOptions = {
  // O perfil por completar não leva à tela de Configurar perfil.
  allowIncompleteProfile?: boolean;
  // A configuração inicial por concluir não leva o administrador à tela de Configuração. Na demonstração também
  // dispensa o tour (a tela do tour é a própria `/configuracao`).
  allowIncompleteSetup?: boolean;
  // O tour pendente da demonstração não leva o administrador à tela do tour. Para quem não é página (route
  // handler): Server Action já é dispensada pelo próprio portão. Sem a variável da demo a opção não muda nada.
  allowPendingTour?: boolean;
};

// O tour da demonstração está pendente para ESTA requisição? Só com `CLOSERY_DEMO=1`, só para o administrador,
// só com o perfil já completo (o Configurar perfil vem antes) e só em página (Server Action nunca). A ordem
// poupa o resto: sem a variável da demo não lê cabeçalho nem cookie.
async function tourPendingFor(
  authz: Authz,
  sessionId: string | null,
): Promise<boolean> {
  if (!isDemoMode()) return false;
  if (!isAdmin(authz) || authz.profileCompleted === false) return false;
  if (sessionId === null) return false;
  return isTourPending(sessionId, await readTourCookie());
}

// O estado do tour para a UI (a tela `/configuracao` em modo tour). `demo` é a variável ligada; `pending` é
// "este administrador ainda não concluiu nem pulou o tour NESTA sessão". Sem demo ou sem sessão, falso.
// Dado de requisição: chame dentro de <Suspense>.
export async function getTourState(): Promise<{
  demo: boolean;
  pending: boolean;
}> {
  if (!isDemoMode()) return { demo: false, pending: false };
  const { authz, sessionId } = await getSessionContext();
  if (!authz) return { demo: true, pending: false };
  return { demo: true, pending: await tourPendingFor(authz, sessionId) };
}

// Três redirecionamentos de primeiro acesso, nesta ordem (o primeiro administrador faz convite → conta →
// /bem-vindo → /configuracao → Concluir → /perfil/configurar → /):
//
// 1. A configuração inicial (`/configuracao`): só o ADMINISTRADOR, e só enquanto `setup_completed_at` é
//    nulo. Operador nunca é redirecionado por ela (a operação ainda está sendo montada, e o convite dele só
//    existe depois). Vem ANTES do perfil: o administrador com a configuração por concluir e o perfil por
//    completar vai primeiro para a configuração.
// 2. A tela do primeiro acesso (Configurar perfil): quem ainda não a concluiu.
// 3. O tour da demonstração (`/configuracao` em modo tour): só com `CLOSERY_DEMO=1`, só o administrador, só
//    com o perfil completo e só enquanto o cookie do tour não for o id da sessão atual (login novo = tour de
//    novo). Server Action e a opção `allowPendingTour` não são redirecionadas.
//
// Os três são UX, não permissão (a sessão e o papel valem do mesmo jeito): por isso o perfil é opcional no
// Authz e as próprias telas, o /bem-vindo, a sidebar e as actions de cada uma usam as opções
// (`appPagesAuth.test.ts` mantém a lista fechada de quem pode). A configuração é lida do banco, uma vez
// por requisição, e só para o administrador.
export async function requireUser(
  options: SessionGateOptions = {},
): Promise<Authz> {
  const { authz, sessionId } = await getSessionContext();
  if (!authz) redirect("/entrar");
  if (
    isAdmin(authz) &&
    !options.allowIncompleteSetup &&
    !(await isSetupComplete())
  ) {
    redirect(SETUP_PATH);
  }
  if (authz.profileCompleted === false && !options.allowIncompleteProfile) {
    redirect(PROFILE_SETUP_PATH);
  }
  if (
    !options.allowIncompleteSetup &&
    !options.allowPendingTour &&
    (await tourPendingFor(authz, sessionId)) &&
    !(await isServerActionRequest())
  ) {
    redirect(SETUP_PATH);
  }
  return authz;
}

// Operador em /admin recebe 404, não 403: não revela o que existe (T12). As opções passam ao portão de
// `requireUser`: o administrador com a configuração inicial por concluir vai para /configuracao antes do 404
// (que só vale para o operador, a quem a configuração nunca se aplica).
export async function requireAdmin(
  options: SessionGateOptions = {},
): Promise<Authz> {
  const authz = await requireUser(options);
  if (!isAdmin(authz)) notFound();
  return authz;
}
