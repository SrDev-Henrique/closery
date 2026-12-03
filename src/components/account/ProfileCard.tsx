import { UserAvatar } from "@/components/app-shell/UserAvatar";
import { Card } from "@/components/ui/card";
import type { Role } from "@/lib/roles";

// "Seu perfil" da Conta: o avatar da pessoa (decorativo, sem botão: o editor de avatar não está nesta
// versão), o chip do papel, o nome e o e-mail. O avatar é o `UserAvatar` de 84 (o maior que ele tem)
// ampliado por `className` para os 188px do handoff (160 no celular): a moldura troca de tamanho, de
// padding e de raio, e a imagem, que é SVG, acompanha o raio de dentro pelo seletor `[&>img]`. A sombra é
// o token `shadow-toast` (o mais próximo da do protótipo; a cor não pode entrar em `.tsx`). Servidor:
// `avatarSrc` vem pronto de quem chama (o gerador é `server-only`).
const AVATAR_CLASS =
  "size-[188px] rounded-[40px] p-1.5 shadow-toast max-md:size-40 [&>img]:rounded-[34px]";

const ROLE_LABEL: Record<Role, string> = {
  admin: "ADMIN",
  operator: "COLEGA",
};

type ProfileCardProps = {
  name: string;
  email: string;
  role: Role;
  avatarSrc: string;
};

export function ProfileCard({
  name,
  email,
  role,
  avatarSrc,
}: ProfileCardProps) {
  return (
    <section aria-labelledby="profile-title" className="flex min-w-0">
      <Card
        variant="panel"
        className="min-w-0 flex-1 flex-row items-center gap-9 overflow-visible rounded-[34px] py-8 pr-10 pl-8 max-md:flex-col max-md:gap-5.5 max-md:px-5.5 max-md:pt-[30px] max-md:pb-6"
      >
        <h2 id="profile-title" className="sr-only">
          Seu perfil
        </h2>
        <UserAvatar
          src={avatarSrc}
          size={84}
          tilt={-4}
          className={AVATAR_CLASS}
        />
        <div className="flex min-w-0 flex-1 flex-col items-start gap-2.5 max-md:items-center max-md:text-center">
          <span className="inline-flex h-[26px] items-center rounded-full bg-accent px-2.5 font-mono text-[11.5px] leading-[26px] font-medium tracking-[0.03em]">
            {ROLE_LABEL[role]}
          </span>
          <div className="flex max-w-full min-w-0 flex-col gap-1">
            <p className="font-heading text-[44px] leading-none font-black tracking-[-0.03em] [overflow-wrap:anywhere] max-md:text-[36px]">
              {name}
            </p>
            <p className="text-base leading-[normal] text-muted-foreground [overflow-wrap:anywhere]">
              {email}
            </p>
          </div>
        </div>
      </Card>
    </section>
  );
}
