import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { OnboardingScreen } from "@/components/onboarding/OnboardingScreen";
import { OnboardingSkeleton } from "@/components/onboarding/OnboardingSkeleton";
import { db } from "@/db";
import { DEMO_HOME_PATH } from "@/features/demo/constants";
import { isSetupComplete } from "@/features/onboarding/setup";
import { loadSetupSnapshot } from "@/features/onboarding/snapshot";
import { loadInactiveCatalog } from "@/features/onboarding/tourInactive";
import { isSetupStep, resolveStep } from "@/features/onboarding/validation";
import { getTourState, requireAdmin } from "@/lib/auth/session";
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
// ao painel (editar a operação depois é na Administração, com Desativar no lugar de Excluir). A única exceção é o
// tour da demonstração (a variável da demo ligada e o tour desta sessão ainda por fazer): a mesma tela abre em modo
// tour, e é o que fecha o laço com o portão, que manda o administrador para cá enquanto o tour está pendente.
async function OnboardingContent({ searchParams }: PageProps) {
  const authz = await requireAdmin({
    allowIncompleteProfile: true,
    allowIncompleteSetup: true,
  });
  const setupComplete = await isSetupComplete();
  const tour = setupComplete ? await getTourState() : null;
  if (setupComplete && !(tour?.demo && tour.pending)) {
    // Na demonstração, quem acabou de concluir ou pular o tour está a caminho do Início (o `router.refresh()` do
    // cliente re-renderiza ESTA página com o cookie já gravado): mandá-lo ao painel venceria a navegação para o
    // Início. Fora da demonstração o destino é o painel, como sempre.
    redirect(tour?.demo ? DEMO_HOME_PATH : "/admin");
  }

  const { etapa } = await searchParams;
  const [snapshot, inactive] = await Promise.all([
    loadSetupSnapshot(db, new Date()),
    setupComplete ? loadInactiveCatalog(db) : null,
  ]);
  // O `?etapa=` é só um atalho para voltar a uma etapa: `resolveStep` não deixa pular pendência.
  const requested = Array.isArray(etapa) ? etapa[0] : etapa;
  const user = {
    name: authz.name,
    email: authz.email,
    avatarSrc: avatarUrl(authz.userId, authz.avatarVersion),
  };

  // O tour não cobra nada: abre na etapa pedida (ou na primeira) e lê também os desativados, para o "Reativar".
  if (inactive) {
    return (
      <OnboardingScreen
        mode="tour"
        snapshot={snapshot}
        inactive={inactive}
        initialStep={isSetupStep(requested) ? requested : "setores"}
        profilePending={false}
        user={user}
      />
    );
  }

  return (
    <OnboardingScreen
      snapshot={snapshot}
      initialStep={resolveStep(requested, snapshot)}
      profilePending={authz.profileCompleted === false}
      user={user}
    />
  );
}
