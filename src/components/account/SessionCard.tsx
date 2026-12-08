import { SignOutButton } from "@/components/auth/SignOutButton";
import { PrivacyLink } from "@/components/privacy/PrivacyLink";
import { Card } from "@/components/ui/card";

// "Sessão" da Conta: com quem a pessoa entrou, o "Sair" e o link de privacidade. Sem o bloco do aparelho
// atual (fora desta versão, P144); as sessões ativas vivem no `ActiveSessions`, embaixo. O espaçador flexível
// mantém o "Sair" embaixo quando o cartão ao lado é mais alto. O link de privacidade é uma linha própria de 44px em qualquer largura
// (README: 14.5px, centrado). Servidor: o botão de sair é o único pedaço de cliente.
export function SessionCard({ email }: { email: string }) {
  return (
    <section aria-labelledby="session-title" className="flex min-w-0">
      <Card variant="panel" className="min-w-0 flex-1 rounded-[34px]">
        <h2
          id="session-title"
          className="font-heading text-[24px] leading-[normal] font-black tracking-[-0.02em]"
        >
          Sessão
        </h2>
        <p className="text-[15px] leading-normal text-muted-foreground [overflow-wrap:anywhere]">
          Você entrou como {email}.
        </p>
        <div aria-hidden="true" className="min-h-1 flex-1" />
        <SignOutButton />
        <PrivacyLink className="inline-flex min-h-11 w-full items-center justify-center text-[14.5px]" />
      </Card>
    </section>
  );
}
