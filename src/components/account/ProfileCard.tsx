"use client";

import { Pencil, Plus } from "lucide-react";
import { type MouseEvent, useRef, useState } from "react";

import { UserAvatar } from "@/components/app-shell/UserAvatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { AvatarCombo, StoredAvatar } from "@/lib/avatarParts";
import type { Role } from "@/lib/roles";

import { AvatarEditorDialog } from "./AvatarEditorDialog";

// "Seu perfil" da Conta: o avatar da pessoa, o chip do papel, o nome e o e-mail, e os dois controles que abrem
// o editor de avatar num diálogo (`AvatarEditorDialog`): o próprio avatar, que é um botão com o selo de lápis
// (sem texto, então com nome e tooltip), e o botão "Editar avatar" ("Criar avatar", primário e com `Plus`, quando
// a pessoa ainda não tem). É o único lugar da Conta que muda o perfil: o nome só se escolhe no primeiro acesso.
//
// O avatar é o `UserAvatar` de 84 (o maior que ele tem) ampliado por `className` para os 188px do handoff (160
// no celular): a moldura troca de tamanho, de padding e de raio, e a imagem, que é SVG, acompanha o raio de
// dentro pelo seletor `[&>img]`. A sombra é o token `shadow-toast` (o mais próximo da do protótipo; a cor não
// pode entrar em `.tsx`). No hover ele desentorta e cresce um pouco, pelas propriedades `rotate` e `scale` (que
// somam à inclinação de −4° do `transform`: −4 + 4 = 0), sem transição com movimento reduzido.
//
// `avatarSrc` vem pronto de quem chama (`avatarUrl(userId, versão)`): a rota desenha o avatar montado ou as
// iniciais. `avatar` e `taken` vêm do servidor (`loadProfileFormData`): o avatar gravado e as combinações de outras
// pessoas. Salvar no diálogo revalida o grupo (app) e a Conta volta com as duas coisas novas, sem recarregar.
const AVATAR_CLASS =
  "relative size-[188px] rounded-[40px] p-1.5 shadow-toast transition-[rotate,scale] duration-200 ease-out group-hover/avatar:scale-[1.03] group-hover/avatar:rotate-4 group-focus-visible/avatar:ring-3 group-focus-visible/avatar:ring-ring/50 max-md:size-40 motion-reduce:transition-none motion-reduce:group-hover/avatar:scale-100 motion-reduce:group-hover/avatar:rotate-0 [&>img]:rounded-[34px]";

const ROLE_LABEL: Record<Role, string> = {
  admin: "ADMIN",
  operator: "COLEGA",
};

type ProfileCardProps = {
  name: string;
  email: string;
  role: Role;
  avatarSrc: string;
  /** O avatar gravado, ou `null` (sem avatar: os controles viram "Criar avatar"). */
  avatar: AvatarCombo | null;
  /** As combinações de OUTRAS pessoas, para o editor bloquear as cores ("EM USO"). */
  taken: readonly StoredAvatar[];
};

export function ProfileCard({
  name,
  email,
  role,
  avatarSrc,
  avatar,
  taken,
}: ProfileCardProps) {
  const [open, setOpen] = useState(false);
  // Os dois controles abrem o mesmo diálogo e o foco volta ao que foi apertado.
  const opener = useRef<HTMLElement | null>(null);
  const label = avatar === null ? "Criar avatar" : "Editar avatar";

  function openFrom(event: MouseEvent<HTMLElement>) {
    opener.current = event.currentTarget;
    setOpen(true);
  }

  return (
    <section aria-labelledby="profile-title" className="flex min-w-0">
      <Card
        variant="panel"
        className="min-w-0 flex-1 flex-row items-center gap-9 overflow-visible rounded-[34px] py-8 pr-10 pl-8 max-md:flex-col max-md:gap-5.5 max-md:px-5.5 max-md:pt-[30px] max-md:pb-6"
      >
        <h2 id="profile-title" className="sr-only">
          Seu perfil
        </h2>
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                aria-label={label}
                aria-haspopup="dialog"
                aria-expanded={open}
                onClick={openFrom}
                className="group/avatar flex-none rounded-[40px] outline-none"
              />
            }
          >
            <UserAvatar
              src={avatarSrc}
              size={84}
              tilt={-4}
              className={AVATAR_CLASS}
            >
              <span
                aria-hidden="true"
                className="absolute -right-1.5 -bottom-1.5 grid size-11 rotate-4 place-items-center rounded-full bg-primary text-primary-foreground ring-4 ring-card"
              >
                <Pencil className="size-[18px]" strokeWidth={2.2} />
              </span>
            </UserAvatar>
          </TooltipTrigger>
          <TooltipContent>{label}</TooltipContent>
        </Tooltip>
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
          <Button
            type="button"
            size="pill"
            variant={avatar === null ? "default" : "accent"}
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={openFrom}
            className="mt-1.5 h-[46px] pr-5 pl-4 text-[15px] [&_svg:not([class*='size-'])]:size-[17px]"
          >
            {avatar === null ? (
              <Plus aria-hidden="true" strokeWidth={2.2} />
            ) : (
              <Pencil aria-hidden="true" strokeWidth={2.2} />
            )}
            {label}
          </Button>
        </div>
      </Card>
      <AvatarEditorDialog
        open={open}
        onOpenChange={setOpen}
        finalFocus={() => opener.current}
        name={name}
        saved={avatar}
        taken={taken}
      />
    </section>
  );
}
