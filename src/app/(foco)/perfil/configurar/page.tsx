import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { ProfileSetup } from "@/components/profile/ProfileSetup";
import { ProfileSetupSkeleton } from "@/components/profile/ProfileSetupSkeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { db } from "@/db";
import { loadProfileFormData } from "@/features/profile/profileView";
import { requireUser } from "@/lib/auth/session";
import { greetingTitle } from "@/lib/names";

export const metadata: Metadata = { title: "Configurar perfil" };

const H1_CLASS =
  "font-heading text-[72px] leading-[0.95] font-black tracking-[-0.04em] break-words max-[999px]:text-[60px] max-[859px]:text-[44px]";

// A tela do primeiro acesso, fora do shell. O eyebrow e o lead são estáticos e saem já na primeira
// resposta; o "Olá, {nome}." e o formulário dependem da sessão e entram em <Suspense> (Cache Components).
export default function Page() {
  return (
    <>
      <section className="mx-auto flex w-full max-w-[1080px] flex-col items-start gap-3.5 px-10 pt-5 pb-9 max-md:px-4 max-md:pt-2 max-md:pb-6">
        <p
          data-slot="profile-setup-eyebrow"
          className="inline-flex h-7 items-center rounded-full bg-card px-3 font-mono text-xs font-medium tracking-[0.06em]"
        >
          PRIMEIRO ACESSO
        </p>
        <Suspense
          fallback={
            <Skeleton
              aria-hidden="true"
              className="h-[68px] w-[420px] max-w-full max-md:h-[42px]"
            />
          }
        >
          <Greeting />
        </Suspense>
        <p
          data-slot="profile-setup-lead"
          className="max-w-[620px] text-[17px] leading-normal text-muted-foreground text-pretty"
        >
          Confira seus dados e, se quiser, monte um avatar. Ele aparece nas
          passagens, solicitações e comentários, para a equipe reconhecer você.
        </p>
      </section>
      <Suspense fallback={<ProfileSetupSkeleton />}>
        <ProfileSetupContent />
      </Suspense>
    </>
  );
}

// Esta é a tela de quem ainda não concluiu o perfil: o portão aceita o perfil por completar (sem isso
// ele redirecionaria para cá mesmo, em laço). Quem já concluiu volta ao Início; editar depois é em Conta.
async function Greeting() {
  const authz = await requireUser({ allowIncompleteProfile: true });
  return <h1 className={H1_CLASS}>{`${greetingTitle(authz.name)}.`}</h1>;
}

async function ProfileSetupContent() {
  const authz = await requireUser({ allowIncompleteProfile: true });
  if (authz.profileCompleted !== false) redirect("/");
  const data = await loadProfileFormData(db, authz);
  // A pessoa sumiu entre a sessão e a leitura: a sessão não vale mais.
  if (!data) redirect("/entrar");
  return <ProfileSetup data={data} mode="setup" />;
}
