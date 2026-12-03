import { cn } from "cn";

import { Skeleton } from "@/components/ui/skeleton";
import { SECTOR_COLOR_BG, type SectorColor } from "@/features/sectors/colors";
import { initialsOf } from "@/lib/names";
import type { Role } from "@/lib/roles";

type ProfilePreviewProps = {
  /** O nome em edição (o rascunho); vazio mostra "Seu nome" apagado (na tinta `muted-foreground`). */
  name: string;
  /** O nome que a pessoa tem hoje: as iniciais do tile saem dele enquanto o rascunho está vazio. */
  fallbackName: string;
  email: string;
  role: Role;
  sector: { name: string; color: SectorColor } | null;
  /** O avatar desenhado (data URI), `null` sem avatar. */
  avatarSrc: string | null;
  /** O avatar existe mas o desenho ainda não chegou (o DiceBear carrega depois da hidratação). */
  avatarLoading: boolean;
};

const CHIP_CLASS =
  "inline-flex h-[26px] items-center gap-[7px] rounded-full bg-accent px-2.5 font-mono text-[11.5px] leading-[26px] font-medium tracking-[0.03em]";

// A prévia do perfil, ao lado do formulário: o que a equipe vai ver. Acompanha o rascunho em tempo real
// (nome e avatar). Em coluna e fixa no topo a partir de 980px de janela; abaixo, uma linha no topo
// (avatar de 104). A moldura é a do `UserAvatar` (`frame`, inclinada -4°) ampliada; fica aqui porque o
// `UserAvatar` só desenha imagem e este tile também mostra as iniciais. Servidor: sem estado.
export function ProfilePreview({
  name,
  fallbackName,
  email,
  role,
  sector,
  avatarSrc,
  avatarLoading,
}: ProfilePreviewProps) {
  const trimmed = name.trim().replace(/\s+/g, " ");
  const initials = initialsOf(trimmed || fallbackName);

  return (
    <section
      aria-label="Prévia do perfil"
      className="flex min-w-0 flex-row items-center gap-[18px] rounded-[34px] bg-card p-5 text-left min-[980px]:sticky min-[980px]:top-0 min-[980px]:flex-col min-[980px]:gap-[22px] min-[980px]:px-6 min-[980px]:pt-[34px] min-[980px]:pb-7 min-[980px]:text-center"
    >
      <div
        // A inclinação é geometria, não cor: não cabe em token.
        style={{ transform: "rotate(-4deg)" }}
        className="box-border size-[104px] flex-none rounded-[28px] bg-frame p-1.5 shadow-toast min-[980px]:size-[188px] min-[980px]:rounded-[40px]"
      >
        {avatarSrc !== null ? (
          // biome-ignore lint/performance/noImgElement: data URI de SVG desenhado no cliente; next/image não otimiza SVG
          <img
            src={avatarSrc}
            alt="Seu avatar"
            draggable={false}
            className="block size-full rounded-[23px] bg-accent min-[980px]:rounded-[34px]"
          />
        ) : avatarLoading ? (
          <Skeleton
            aria-hidden="true"
            className="size-full rounded-[23px] min-[980px]:rounded-[34px]"
          />
        ) : (
          <span
            aria-hidden="true"
            className="grid size-full place-items-center rounded-[23px] bg-accent font-heading text-[34px] font-black tracking-[-0.03em] min-[980px]:rounded-[34px] min-[980px]:text-[56px]"
          >
            {initials}
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2.5 min-[980px]:items-center">
        <div className="flex max-w-full min-w-0 flex-col gap-1">
          <p
            className={cn(
              "font-heading text-[26px] leading-none font-black tracking-[-0.03em] [overflow-wrap:anywhere] min-[980px]:text-4xl",
              // Apagado pela tinta do token, não por opacidade: 45% sobre o cartão dava 2,8:1 no claro (texto grande pede 3:1).
              trimmed === "" && "text-muted-foreground",
            )}
          >
            {trimmed || "Seu nome"}
          </p>
          <p className="text-[15px] text-muted-foreground [overflow-wrap:anywhere]">
            {email}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 min-[980px]:justify-center">
          <span data-slot="profile-role-chip" className={CHIP_CLASS}>
            {role === "admin" ? "ADMIN" : "OPERADOR"}
          </span>
          {sector ? (
            <span className={CHIP_CLASS}>
              <span
                aria-hidden="true"
                className={cn(
                  "size-[9px] flex-none rounded-full",
                  SECTOR_COLOR_BG[sector.color],
                )}
              />
              {sector.name}
            </span>
          ) : null}
        </div>
        <p className="mt-2 text-[13.5px] text-muted-foreground max-[979px]:hidden">
          Assim a equipe vê você.
        </p>
      </div>
    </section>
  );
}
