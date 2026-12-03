import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { OnboardingScreen } from "@/components/onboarding/OnboardingScreen";
import { OnboardingSkeleton } from "@/components/onboarding/OnboardingSkeleton";
import { db } from "@/db";
import { isSetupComplete } from "@/features/onboarding/setup";
import { loadSetupSnapshot } from "@/features/onboarding/snapshot";
import { resolveStep } from "@/features/onboarding/validation";
import { requireAdmin } from "@/lib/auth/session";
import { avatarUrl } from "@/lib/avatarUrl";

export const metadata: Metadata = { title: "Configuração inicial" };

type PageProps = {
  searchParams: Promise<{ etapa?: string | string[] }>;
};

// A tela da configuração inicial do primeiro administrador. Nada nela é estático: a sessão, o estado da
// configuração e os dados são de requisição, então tudo fica dentro do <Suspense> (Cache Components) e a
// primeira resposta é o esqueleto.
export default function Page({ searchParams }: PageProps) {
  return (
    <Suspense fallback={<OnboardingSkeleton />}>
      <OnboardingContent searchParams={searchParams} />
    </Suspense>
  );
}

// O portão aceita a configuração por concluir E o perfil por completar (sem isso ele redirecionaria para cá
// mesmo, em laço; e o primeiro administrador só faz o perfil depois de Concluir). Operador recebe 404 do
// próprio `requireAdmin`. Quem é administrador e já concluiu a configuração não tem o que fazer aqui: volta
// ao painel (editar a operação depois é na Administração, com Desativar no lugar de Excluir).
async function OnboardingContent({ searchParams }: PageProps) {
  const authz = await requireAdmin({
    allowIncompleteProfile: true,
    allowIncompleteSetup: true,
  });
  if (await isSetupComplete()) redirect("/admin");

  const { etapa } = await searchParams;
  const snapshot = await loadSetupSnapshot(db, new Date());
  // O `?etapa=` é só um atalho para voltar a uma etapa: `resolveStep` não deixa pular pendência.
  const requested = Array.isArray(etapa) ? etapa[0] : etapa;

  return (
    <OnboardingScreen
      snapshot={snapshot}
      initialStep={resolveStep(requested, snapshot)}
      profilePending={authz.profileCompleted === false}
      user={{
        name: authz.name,
        email: authz.email,
        avatarSrc: avatarUrl(authz.userId, authz.avatarVersion),
      }}
    />
  );
}
