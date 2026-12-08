import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActiveSessions } from "@/components/account/ActiveSessions";
import { NoAvatarNotice } from "@/components/account/NoAvatarNotice";
import { ProfileCard } from "@/components/account/ProfileCard";
import { SessionCard } from "@/components/account/SessionCard";
import { PageHero } from "@/components/app-shell/PageHero";
import { PasskeyManager } from "@/components/auth/PasskeyManager";
import { Skeleton } from "@/components/ui/skeleton";
import { db } from "@/db";
import { loadProfileFormData } from "@/features/profile/profileView";
import { loadActiveSessions } from "@/features/sessions/activeSessions";
import { getSessionId, requireUser } from "@/lib/auth/session";
import { avatarUrl } from "@/lib/avatarUrl";

export const metadata: Metadata = { title: "Conta" };

// Perfil e Sessão lado a lado a partir de 900 de área útil (`@container/main` do layout do app), uma
// coluna abaixo; Passkeys e Sessões ativas embaixo, em largura inteira. O container (1240, padding 40/16) é o
// do layout.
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
// como semente e a versão da combinação (`?v=`), como na sidebar: ao salvar o avatar no diálogo a versão
// muda e o navegador pede a imagem nova. A Conta só edita o avatar (o nome se escolhe no primeiro acesso): o
// `ProfileCard` recebe o avatar gravado e as combinações de outras pessoas (as cores "EM USO") e abre o editor
// num diálogo; sem avatar, o aviso do handoff aparece entre o perfil e as passkeys. As sessões ativas vêm do
// servidor, com o id da sessão atual (para marcar "Este aparelho" e nunca oferecer o "Encerrar" dela) e o
// "agora" da requisição (o "ativa agora" e o "hoje às"); `new Date()` só depois do `requireUser()`, que já
// tornou a renderização dinâmica (Cache Components).
async function AccountContent() {
  const authz = await requireUser();
  const { userId, name, email, role } = authz;
  const sessionId = await getSessionId();
  const [profile, activeSessions] = await Promise.all([
    loadProfileFormData(db, authz),
    loadActiveSessions(db, authz, sessionId, new Date()),
  ]);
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
          avatar={profile.avatar}
          taken={profile.taken}
        />
        <SessionCard email={email} />
      </div>
      {profile.avatar === null ? <NoAvatarNotice /> : null}
      <PasskeyManager />
      <ActiveSessions {...activeSessions} />
    </div>
  );
}

// A mesma grade da tela real: dois cartões de raio 34 em cima (252px o perfil, com o avatar de 188) e os de
// Passkeys e Sessões ativas (raio 30) embaixo. O aviso de "sem avatar" não entra: só se sabe depois da sessão.
function AccountFallback() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <div className={TOP_GRID_CLASS}>
        <Skeleton className="h-[252px] rounded-[34px] max-md:h-[393px]" />
        <Skeleton className="h-[252px] rounded-[34px]" />
      </div>
      <Skeleton className="h-[148px] rounded-[30px]" />
      <Skeleton className="h-[326px] rounded-[30px]" />
    </div>
  );
}
