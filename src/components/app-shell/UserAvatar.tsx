import { cn } from "cn";
import type { ReactNode } from "react";

export type UserAvatarSize = 26 | 30 | 34 | 36 | 40 | 44 | 52 | 64 | 84;

// Classes inteiras e estáticas (o Tailwind só gera o que aparece escrito).
// Moldura = tamanho cheio (border-box). Padding e raios são os do protótipo
// (Inicio.dc.html), que vence a spec nesses valores finos: 2,5px nos de 34 e
// 36, 3px nos de 44, 52 e 64, 4px no de 84; a imagem acompanha a curva da moldura.
const SIZE_CLASSES: Record<
  UserAvatarSize,
  { frame: string; image: string; inner: number }
> = {
  // "Criada por" do cartão do Quadro e a coluna Quem criou da Tabela de Solicitações (handoff #4): moldura 26
  // com 2px de padding e raios 9/7 (valor fino do protótipo renderizado; o README diz "padding 2, raio 9").
  26: {
    frame: "size-[26px] p-[2px] rounded-[9px]",
    image: "rounded-[7px]",
    inner: 22,
  },
  // "Criada por" do preview em painel (handoff #4 §8): moldura 30 com 2px de padding e raios 10/8 (valor do
  // protótipo renderizado; a imagem tem 26px de lado).
  30: {
    frame: "size-[30px] p-[2px] rounded-[10px]",
    image: "rounded-[8px]",
    inner: 26,
  },
  34: {
    frame: "size-[34px] p-[2.5px] rounded-[11px]",
    image: "rounded-[9px]",
    inner: 29,
  },
  36: {
    frame: "size-[36px] p-[2.5px] rounded-[12px]",
    image: "rounded-[10px]",
    inner: 31,
  },
  // Timeline de entrega do handoff de Passagem de turno: moldura 40px com
  // 3px de padding e raios 14/11 (valor fino do protótipo, não da spec).
  40: {
    frame: "size-[40px] p-[3px] rounded-[14px]",
    image: "rounded-[11px]",
    inner: 34,
  },
  44: {
    frame: "size-[44px] p-[3px] rounded-[15px]",
    image: "rounded-[12px]",
    inner: 38,
  },
  52: {
    frame: "size-[52px] p-[3px] rounded-[17px]",
    image: "rounded-[14px]",
    inner: 46,
  },
  // O vazio "sem itens" da passagem de turno (handoff #3): moldura 64px com 3px de padding e
  // raios 21/18 (valor fino do protótipo renderizado, não da spec).
  64: {
    frame: "size-[64px] p-[3px] rounded-[21px]",
    image: "rounded-[18px]",
    inner: 58,
  },
  84: {
    frame: "size-[84px] p-1 rounded-[26px]",
    image: "rounded-[22px]",
    inner: 76,
  },
};

// Avatar decorativo (alt vazio): o nome da pessoa sempre aparece ao lado.
// `src` é a URL de `avatarUrl` (src/lib/avatarUrl.ts) ou um data URI do editor. `children` (raro) são o que
// se pendura na moldura, depois da imagem: o selo de lápis do "Seu perfil" da Conta, que gira com ela. Quem os
// passa dá `relative` à moldura por `className`.
export function UserAvatar({
  src,
  size,
  tilt,
  frame = "default",
  className,
  children,
}: {
  src: string;
  size: UserAvatarSize;
  tilt?: number;
  frame?: "default" | "on-pastel";
  className?: string;
  children?: ReactNode;
}) {
  const sizing = SIZE_CLASSES[size];
  return (
    <div
      data-slot="user-avatar"
      className={cn(
        "box-border flex-none",
        sizing.frame,
        frame === "on-pastel" ? "bg-on-pastel" : "bg-frame",
        className,
      )}
      // A inclinação é geometria, não cor: não cabe em token.
      style={tilt ? { transform: `rotate(${tilt}deg)` } : undefined}
    >
      {/* biome-ignore lint/performance/noImgElement: SVG da rota de avatar (ou data URI do editor); next/image não otimiza SVG */}
      <img
        src={src}
        alt=""
        width={sizing.inner}
        height={sizing.inner}
        draggable={false}
        className={cn("block size-full", sizing.image)}
      />
      {children}
    </div>
  );
}
