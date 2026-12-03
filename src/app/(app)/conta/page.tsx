import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ProfileCard } from "@/components/account/ProfileCard";
import { SessionCard } from "@/components/account/SessionCard";
import { PageHero } from "@/components/app-shell/PageHero";
import { PasskeyManager } from "@/components/auth/PasskeyManager";
import { ProfileSetup } from "@/components/profile/ProfileSetup";
import { Skeleton } from "@/components/ui/skeleton";
import { db } from "@/db";
import { loadProfileFormData } from "@/features/profile/profileView";
import { requireUser } from "@/lib/auth/session";
import { avatarUrl } from "@/lib/avatarUrl";

export const metadata: Metadata = { title: "Conta" };

// Perfil e Sessão lado a lado a partir de 900 de área útil (`@container/main` do layout do app), uma
// coluna abaixo; Passkeys embaixo, em largura inteira. O container (1240, padding 40/16) é o do layout.
const TOP_GRID_CLASS =
  "grid grid-cols-1 gap-4 @min-[900px]/main:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)]";

// O título é estático: fica fora do <Suspense> e aparece já na primeira resposta. O `pb-9` (36px;
// 24px no celular) é a margem do `h1` do protótipo.
export default function Page() {
  return (
    <div className="flex flex-col">
      <PageHero title="Conta" className="pb-9 max-md:pb-6" />
      <Suspense fallback={<AccountFallback />}>
        <AccountContent />
      </Suspense>
    </div>
  );
}

// A sessão é dado de requisição: só pode ser lida dentro do <Suspense>. O avatar é a URL da rota, com o id
// como semente e a versão da combinação (`?v=`), como na sidebar: ao salvar o "Editar perfil" a versão
// muda e o navegador pede a imagem nova. O "Editar perfil" é o mesmo formulário do primeiro acesso.
async function AccountContent() {
  const authz = await requireUser();
  const { userId, name, email, role } = authz;
  const profile = await loadProfileFormData(db, authz);
  // A pessoa sumiu entre a sessão e a leitura: a sessão não vale mais.
  if (!profile) redirect("/entrar");
  return (
    <div className="flex flex-col gap-4">
      <div className={TOP_GRID_CLASS}>
        <ProfileCard
          name={name}
          email={email}
          role={role}
          avatarSrc={avatarUrl(userId, authz.avatarVersion)}
        />
        <SessionCard email={email} />
      </div>
      <section aria-label="Editar perfil">
        <ProfileSetup data={profile} mode="edit" />
      </section>
      <PasskeyManager />
    </div>
  );
}

// A mesma grade da tela real: dois cartões de raio 34 em cima (252px o perfil, com o avatar de 188), os
// dois do "Editar perfil" (raio 30) e o de Passkeys embaixo.
function AccountFallback() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <div className={TOP_GRID_CLASS}>
        <Skeleton className="h-[252px] rounded-[34px] max-md:h-[334px]" />
        <Skeleton className="h-[252px] rounded-[34px]" />
      </div>
      <Skeleton className="h-[330px] rounded-[30px]" />
      <Skeleton className="h-[170px] rounded-[30px]" />
      <Skeleton className="h-[148px] rounded-[30px]" />
    </div>
  );
}
