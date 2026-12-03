import { cn } from "cn";

import { UserAvatar, type UserAvatarSize } from "./UserAvatar";

export type StackedAvatar = {
  // Chave React: estável e única na pilha (o papel da pessoa ou o id dela).
  id: string;
  // Data URI de `avatarDataUri(userId)` (src/lib/avatar.ts), gerado no servidor.
  src: string;
  // Inclinação em graus; sem ela, o avatar fica reto.
  tilt?: number;
};

// Classes inteiras e estáticas (o Tailwind só gera o que aparece escrito): 8px é o padrão e 10px é o do hub
// de /admin (a pilha de 40px da Equipe).
const OVERLAP_CLASS = { 8: "-ml-2", 10: "-ml-2.5" } as const;

// Avatares sobrepostos numa linha de texto (pack de correção do Início, spec
// §6.4.1). Na ordem recebida: o primeiro fica por cima de todos (`relative
// z-1`, o `z-index: 1` do protótipo) e cada um depois dele entra 8px por baixo
// do anterior (`-ml-2`; `overlap={10}` troca por 10px). Decorativo como o
// `UserAvatar`: o nome das pessoas está no texto ao lado. Lista vazia não
// desenha nada.
export function AvatarStack({
  avatars,
  size,
  frame = "default",
  overlap = 8,
  className,
}: {
  avatars: readonly StackedAvatar[];
  size: UserAvatarSize;
  frame?: "default" | "on-pastel";
  overlap?: keyof typeof OVERLAP_CLASS;
  className?: string;
}) {
  if (avatars.length === 0) return null;
  return (
    <div
      data-slot="avatar-stack"
      className={cn("flex flex-none items-center", className)}
    >
      {avatars.map((avatar, index) => (
        <UserAvatar
          key={avatar.id}
          src={avatar.src}
          size={size}
          tilt={avatar.tilt}
          frame={frame}
          className={index === 0 ? "relative z-1" : OVERLAP_CLASS[overlap]}
        />
      ))}
    </div>
  );
}
