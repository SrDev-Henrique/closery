import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthColumns } from "@/components/auth/AuthColumns";
import { AuthHero } from "@/components/auth/AuthHero";
import { DemoAuthPanel } from "@/components/auth/DemoAuthPanel";
import { SignInPanel } from "@/components/auth/SignInPanel";
import { DemoSwitch } from "@/components/demo/DemoSwitch";
import { Skeleton } from "@/components/ui/skeleton";
import { DEMO_SIGNIN_LEAD } from "@/features/demo/copy";
import { isDemoRequest } from "@/features/demo/demoRequest";
import { authEnv } from "@/lib/auth";
import { enabledSocialProviders } from "@/lib/auth/env";
import { getAuthz } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Entrar" };

const INVITE_ONLY_LEAD = "O acesso é só por convite.";

// Page não lê sessão nem searchParams: ambos são dados de requisição e só
// podem ser aguardados dentro do <Suspense> (Cache Components). O título e a
// frase (o `h1` da página) não dependem deles e chegam com o casco estático; só
// o cartão espera a sessão. A frase só muda na demonstração pública (`CLOSERY_DEMO=1`, lida na requisição pelo
// `DemoSwitch`): o casco estático e a produção seguem com a frase de sempre.
export default function Page(props: PageProps<"/entrar">) {
  return (
    <AuthColumns>
      <AuthHero
        title="Entrar no Closery"
        lead={
          <Suspense fallback={INVITE_ONLY_LEAD}>
            <DemoSwitch demo={DEMO_SIGNIN_LEAD} otherwise={INVITE_ONLY_LEAD} />
          </Suspense>
        }
      />
      <Suspense fallback={<SignInFallback />}>
        <SignInContent searchParams={props.searchParams} />
      </Suspense>
    </AuthColumns>
  );
}

async function SignInContent({
  searchParams,
}: {
  searchParams: PageProps<"/entrar">["searchParams"];
}) {
  // Quem já está logado não precisa da tela de entrada.
  if (await getAuthz()) redirect("/");

  const query = await searchParams;
  const providers = enabledSocialProviders(authEnv);
  const initialErrorCode = typeof query.error === "string" ? query.error : null;
  // Na demonstração pública o cartão traz o visitante e o cadastro aberto; a produção segue com o de sempre.
  if (await isDemoRequest()) {
    return (
      <DemoAuthPanel
        providers={providers}
        initialErrorCode={initialErrorCode}
      />
    );
  }
  return (
    <SignInPanel providers={providers} initialErrorCode={initialErrorCode} />
  );
}

// O cartão enquanto a sessão carrega: as formas do cartão pronto (dois campos de 52px, o botão de 54px, o
// separador e um jeito alternativo de 52px), na mesma região "Entrar".
function SignInFallback() {
  return (
    <AuthCard label="Entrar" aria-busy="true">
      <div className="flex flex-col gap-[18px]">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-3.5 w-14" />
          <Skeleton className="h-[52px] w-full rounded-2xl" />
        </div>
        <div className="flex flex-col gap-2">
          <Skeleton className="h-3.5 w-14" />
          <Skeleton className="h-[52px] w-full rounded-2xl" />
        </div>
        <Skeleton className="mt-1 h-[54px] w-full rounded-full" />
      </div>
      <Skeleton className="h-px w-full" />
      <Skeleton className="h-[52px] w-full rounded-full" />
    </AuthCard>
  );
}
