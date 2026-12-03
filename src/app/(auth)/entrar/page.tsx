import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthColumns } from "@/components/auth/AuthColumns";
import { AuthHero } from "@/components/auth/AuthHero";
import { SignInPanel } from "@/components/auth/SignInPanel";
import { Skeleton } from "@/components/ui/skeleton";
import { authEnv } from "@/lib/auth";
import { enabledSocialProviders } from "@/lib/auth/env";
import { getAuthz } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Entrar" };

// Page não lê sessão nem searchParams: ambos são dados de requisição e só
// podem ser aguardados dentro do <Suspense> (Cache Components). O título e a
// frase (o `h1` da página) não dependem deles e chegam com o casco estático; só
// o cartão espera a sessão.
export default function Page(props: PageProps<"/entrar">) {
  return (
    <AuthColumns>
      <AuthHero title="Entrar no Closery" lead="O acesso é só por convite." />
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
  return (
    <SignInPanel
      providers={enabledSocialProviders(authEnv)}
      initialErrorCode={typeof query.error === "string" ? query.error : null}
    />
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
