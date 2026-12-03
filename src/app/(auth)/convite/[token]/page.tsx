import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AuthCard, AuthCardFooter } from "@/components/auth/AuthCard";
import { AuthColumns } from "@/components/auth/AuthColumns";
import { AuthHero } from "@/components/auth/AuthHero";
import { InviteSentence } from "@/components/auth/InviteSentence";
import { InviteSignup } from "@/components/auth/InviteSignup";
import { InviteUnavailable } from "@/components/auth/InviteUnavailable";
import { PrivacyLink } from "@/components/privacy/PrivacyLink";
import { Skeleton } from "@/components/ui/skeleton";
import { db } from "@/db";
import { findInviteByToken } from "@/features/invites/inviteQueries";
import { authEnv } from "@/lib/auth";
import { enabledSocialProviders } from "@/lib/auth/env";

export const metadata: Metadata = { title: "Convite" };

type InvitePageProps = PageProps<"/convite/[token]">;

// Page não lê params/searchParams: eles são dados de requisição e só podem
// ser aguardados dentro do <Suspense> (Cache Components).
export default function Page(props: InvitePageProps) {
  return (
    <Suspense fallback={<InviteFallback />}>
      <InviteContent params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function InviteContent({
  params,
  searchParams,
}: {
  params: InvitePageProps["params"];
  searchParams: InvitePageProps["searchParams"];
}) {
  const { token } = await params;
  const query = await searchParams;
  // new Date() só depois de marcar a renderização como dinâmica (Cache
  // Components). Aguardar params/searchParams não basta: sem isto o servidor
  // registra "encountered the unstable value new Date()" a cada requisição.
  await connection();
  const details = await findInviteByToken(db, token, new Date());

  if (!details) return <InviteUnavailable reason="not_found" />;
  if (details.state !== "valid") {
    return <InviteUnavailable reason={details.state} />;
  }

  // Sem o avatar de quem convidou (a rota de avatar exige sessão, e quem abre o convite ainda não tem):
  // o nome, o setor e o papel já estão na frase, em texto.
  return (
    <AuthColumns>
      <AuthHero
        title="Você foi convidado"
        lead={<InviteSentence details={details} />}
        className="gap-4"
        leadClassName="max-w-[460px] text-[17px] leading-[1.6] text-foreground min-[760px]:text-xl"
      />
      <AuthCard label="Criar conta">
        <InviteSignup
          token={token}
          providers={enabledSocialProviders(authEnv)}
          defaultName={details.inviteeLabel ?? ""}
          initialErrorCode={
            typeof query.error === "string" ? query.error : null
          }
        />
        <AuthCardFooter className="pt-2.5">
          <PrivacyLink className="inline-flex min-h-11 items-center text-[14.5px]" />
        </AuthCardFooter>
      </AuthCard>
    </AuthColumns>
  );
}

// Esqueleto enquanto a página lê o convite: a coluna de texto e o cartão com os campos, na mesma disposição.
// `Skeleton` é `accent`, que se vê sobre o `card` do cartão.
function InviteFallback() {
  return (
    <AuthColumns>
      <div aria-hidden="true" className="flex flex-col gap-4">
        <Skeleton className="h-11 w-4/5 rounded-2xl min-[960px]:h-20" />
        <Skeleton className="h-11 w-3/5 rounded-2xl min-[960px]:h-20" />
        <Skeleton className="mt-2 h-6 w-full max-w-[420px] rounded-full" />
      </div>
      <AuthCard label="Lendo o convite" aria-busy="true">
        <div aria-hidden="true" className="flex flex-col gap-[18px]">
          <Skeleton className="h-[52px] w-full rounded-2xl" />
          <Skeleton className="h-[52px] w-full rounded-2xl" />
          <Skeleton className="h-[52px] w-full rounded-2xl" />
          <Skeleton className="h-[54px] w-full rounded-full" />
        </div>
      </AuthCard>
    </AuthColumns>
  );
}
