import "server-only";

import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { type Authz, isAdmin, toAuthz } from "@/features/authz/authz";
import { SETUP_PATH } from "@/features/onboarding/paths";
import { isSetupComplete } from "@/features/onboarding/setup";
import { PROFILE_SETUP_PATH } from "@/features/profile/paths";
import { auth } from "@/lib/auth";

// Lê a sessão fresca do banco (sem cookieCache: desativar vale na hora) e
// memoiza por requisição. Chame sempre dentro de <Suspense> (Cache Components);
// nunca de função "use cache".
// `disableRefresh`: o render só lê. Sem isso o Better Auth estenderia
// `expiresAt` no banco e descartaria o Set-Cookie (RSC), e o cookie nunca seria
// renovado. A renovação (banco + cookie) é do SessionKeepAlive, via HTTP.
export const getAuthz: () => Promise<Authz | null> = cache(async () => {
  const session = await auth.api.getSession({
    headers: await headers(),
    query: { disableRefresh: true },
  });
  return toAuthz(session?.user);
});

export type SessionGateOptions = {
  // O perfil por completar não leva à tela de Configurar perfil.
  allowIncompleteProfile?: boolean;
  // A configuração inicial por concluir não leva o administrador à tela de Configuração.
  allowIncompleteSetup?: boolean;
};

// Dois redirecionamentos de primeiro acesso, nesta ordem (o primeiro administrador faz convite → conta →
// /bem-vindo → /configuracao → Concluir → /perfil/configurar → /):
//
// 1. A configuração inicial (`/configuracao`): só o ADMINISTRADOR, e só enquanto `setup_completed_at` é
//    nulo. Operador nunca é redirecionado por ela (a operação ainda está sendo montada, e o convite dele só
//    existe depois). Vem ANTES do perfil: o administrador com a configuração por concluir e o perfil por
//    completar vai primeiro para a configuração.
// 2. A tela do primeiro acesso (Configurar perfil): quem ainda não a concluiu.
//
// Os dois são UX, não permissão (a sessão e o papel valem do mesmo jeito): por isso o perfil é opcional no
// Authz e as próprias telas, o /bem-vindo, a sidebar e as actions de cada uma usam as opções
// (`appPagesAuth.test.ts` mantém a lista fechada de quem pode). A configuração é lida do banco, uma vez
// por requisição, e só para o administrador.
export async function requireUser(
  options: SessionGateOptions = {},
): Promise<Authz> {
  const authz = await getAuthz();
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
