import { User } from "lucide-react";

// O aviso de quem ainda não tem avatar (handoff da Conta): um bloco `warning` (raio 24) com o ícone `User` e o
// porquê de criar um. Só aparece sem avatar, entre o "Seu perfil" e as passkeys; o botão "Criar avatar" do
// "Seu perfil" é o caminho. Informação, não erro: sem `role="alert"`. Servidor: sem estado.
export function NoAvatarNotice() {
  return (
    <div
      role="note"
      data-slot="no-avatar-notice"
      className="flex items-start gap-3.5 rounded-3xl bg-warning px-5 py-4 text-warning-foreground"
    >
      <User
        aria-hidden="true"
        strokeWidth={2.2}
        className="mt-0.5 size-[18px] flex-none"
      />
      <p className="text-[15px] leading-normal text-pretty">
        Você ainda não tem avatar. Ele aparece nas passagens, solicitações e
        comentários, para a equipe reconhecer você.
      </p>
    </div>
  );
}
