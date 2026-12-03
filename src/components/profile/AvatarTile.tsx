import { cn } from "cn";

import { Skeleton } from "@/components/ui/skeleton";

type AvatarTileProps = {
  /** O avatar desenhado (data URI), `null` sem avatar. */
  src: string | null;
  /** O avatar existe mas o desenho ainda não chegou (o DiceBear carrega depois da hidratação). */
  loading: boolean;
  /** As iniciais que aparecem no lugar do avatar quando não há. */
  initials: string;
  /** O texto alternativo da imagem ("Seu avatar" na prévia do perfil, "Prévia do avatar" no editor). */
  alt?: string;
  /** A moldura: tamanho, raio e padding (cada tela dá os seus). */
  className?: string;
  /** O raio de dentro (da imagem, do esqueleto e das iniciais), que acompanha o da moldura. */
  innerClassName?: string;
  /** O tamanho das iniciais. */
  initialsClassName?: string;
};

// O tile do avatar de uma prévia: a moldura (`frame`, inclinada −4°, com a sombra do token) com a imagem do
// avatar, o esqueleto enquanto o desenho carrega ou as iniciais da pessoa. É da prévia do Configurar perfil e
// do editor de avatar da Conta; fica separado do `UserAvatar` porque este só desenha imagem (a URL da rota) e
// o tile também mostra as iniciais e tem a moldura ampliada. Servidor: sem estado.
export function AvatarTile({
  src,
  loading,
  initials,
  alt = "Seu avatar",
  className,
  innerClassName,
  initialsClassName,
}: AvatarTileProps) {
  return (
    <div
      data-slot="avatar-tile"
      // A inclinação é geometria, não cor: não cabe em token.
      style={{ transform: "rotate(-4deg)" }}
      className={cn("box-border flex-none bg-frame shadow-toast", className)}
    >
      {src !== null ? (
        // biome-ignore lint/performance/noImgElement: data URI de SVG desenhado no cliente; next/image não otimiza SVG
        <img
          src={src}
          alt={alt}
          draggable={false}
          className={cn("block size-full bg-accent", innerClassName)}
        />
      ) : loading ? (
        <Skeleton
          aria-hidden="true"
          className={cn("size-full", innerClassName)}
        />
      ) : (
        <span
          aria-hidden="true"
          className={cn(
            "grid size-full place-items-center bg-accent font-heading font-black tracking-[-0.03em]",
            innerClassName,
            initialsClassName,
          )}
        >
          {initials}
        </span>
      )}
    </div>
  );
}
