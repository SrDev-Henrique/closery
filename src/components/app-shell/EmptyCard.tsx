import type { ReactNode } from "react";

import {
  UserAvatar,
  type UserAvatarSize,
} from "@/components/app-shell/UserAvatar";

// O botão primário de 48px do vazio. Quem passa um `<Link>` como `action` usa esta classe.
export const EMPTY_CARD_ACTION_CLASS =
  "inline-flex h-12 items-center justify-center rounded-full bg-primary px-5 font-heading text-base leading-[normal] font-bold text-primary-foreground outline-none focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-ring/50";

/**
 * Vazio em cartão grande, com um avatar genérico: o de Passagens. Servidor
 * (sem "use client"): o `avatarSrc` é gerado por quem chama. O vazio simples
 * das listas de cadastro continua sendo o `EmptyState` do admin.
 */
export function EmptyCard({
  title,
  description,
  avatarSrc,
  avatarSize = 84,
  action,
}: {
  title: string;
  description?: string;
  avatarSrc: string;
  avatarSize?: UserAvatarSize;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-[32px] bg-card p-8 max-md:p-5.5">
      <UserAvatar src={avatarSrc} size={avatarSize} tilt={-5} />
      <div className="flex flex-col gap-1.5">
        <h2 className="font-heading text-[28px] leading-[1.1] font-black tracking-[-0.02em]">
          {title}
        </h2>
        {description && (
          <p className="text-[15px] leading-[normal] text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}
