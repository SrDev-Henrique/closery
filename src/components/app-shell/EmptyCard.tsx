import { cn } from "cn";
import type { ReactNode } from "react";

import {
  UserAvatar,
  type UserAvatarSize,
} from "@/components/app-shell/UserAvatar";
import { SECTOR_COLOR_BG, type SectorColor } from "@/features/sectors/colors";

// O botão primário de 48px do vazio. Quem passa um `<Link>` como `action` usa esta classe.
export const EMPTY_CARD_ACTION_CLASS =
  "inline-flex h-12 items-center justify-center rounded-full bg-primary px-5 font-heading text-base leading-[normal] font-bold text-primary-foreground outline-none focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-ring/50";

// O mesmo botão dentro do cartão na cor do setor (`tone="sector"`): tinta fixa, igual nos dois temas
// (o `bg-primary` vira creme no escuro e some no pastel), padding 22 e gap 10 para o ícone de 18px, e o
// contorno de 2px na tinta no foco, como o `on-pastel` do `Button`.
export const EMPTY_CARD_ACTION_ON_PASTEL_CLASS =
  "inline-flex h-12 items-center justify-center gap-2.5 rounded-full bg-on-pastel px-[22px] font-heading text-base leading-[normal] font-bold text-on-pastel-ink outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-on-pastel";

// Três desenhos, todos do protótipo: o cartão de hoje (avatar 84, título 28), o do setor (título 32,
// padding 28/32) e o compacto do avatar de 64 (o vazio "sem itens": título 26, gap 14, texto de 1,5).
const LAYOUT = {
  card: {
    outer: "gap-4 p-8 max-md:p-5.5",
    text: "gap-1.5",
    title: "text-[28px] leading-[1.1]",
    description: "leading-[normal]",
  },
  compact: {
    outer: "gap-3.5 px-8 py-7 max-md:p-5.5",
    text: "gap-2.5",
    title: "text-[26px] leading-[1.1]",
    description: "max-w-[520px] leading-[1.5] text-pretty",
  },
  sector: {
    outer: "gap-4 px-8 py-7 max-md:p-5.5",
    text: "gap-1.5",
    title: "text-[32px] leading-[1.05]",
    description: "leading-[normal]",
  },
} as const;

type EmptyCardProps = {
  title: string;
  description?: string;
  avatarSrc: string;
  avatarSize?: UserAvatarSize;
  action?: ReactNode;
} & ({ tone?: "card"; color?: never } | { tone: "sector"; color: SectorColor });

/**
 * Vazio em cartão grande, com um avatar genérico: o de Passagens. Servidor
 * (sem "use client"): o `avatarSrc` é gerado por quem chama. O vazio simples
 * das listas de cadastro continua sendo o `EmptyState` do admin.
 *
 * `tone="sector"` pinta o cartão na cor do setor (`color`, obrigatória com ele) e põe o texto em
 * `--on-pastel`/`--on-pastel-muted`; a ação, aí, usa `EMPTY_CARD_ACTION_ON_PASTEL_CLASS`.
 */
export function EmptyCard(props: EmptyCardProps) {
  const { title, description, avatarSrc, avatarSize = 84, action } = props;
  const sectorColor = props.tone === "sector" ? props.color : null;
  const layout =
    sectorColor !== null
      ? LAYOUT.sector
      : avatarSize === 64
        ? LAYOUT.compact
        : LAYOUT.card;
  return (
    <div
      data-slot="empty-card"
      data-tone={sectorColor !== null ? "sector" : "card"}
      className={cn(
        "flex flex-col items-start rounded-[32px]",
        sectorColor !== null
          ? `${SECTOR_COLOR_BG[sectorColor]} text-on-pastel`
          : "bg-card",
        layout.outer,
      )}
    >
      <UserAvatar
        src={avatarSrc}
        size={avatarSize}
        tilt={-5}
        frame={sectorColor !== null ? "on-pastel" : "default"}
      />
      <div className={cn("flex flex-col", layout.text)}>
        <h2
          className={cn(
            "font-heading font-black tracking-[-0.02em]",
            layout.title,
          )}
        >
          {title}
        </h2>
        {description && (
          <p
            className={cn(
              "text-[15px]",
              layout.description,
              sectorColor !== null
                ? "text-on-pastel-muted"
                : "text-muted-foreground",
            )}
          >
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}
