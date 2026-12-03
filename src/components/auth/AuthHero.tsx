import { cn } from "cn";
import type { ReactNode } from "react";

// Coluna de texto das telas de acesso: o `h1` e a frase de apoio. O `h1` é Satoshi 900 com 84px em duas
// colunas (viewport a partir de 960px), 64px em uma coluna e 44px no celular (abaixo de 760px); a frase é
// Geist 19px (16px no celular) em `muted-foreground`, até 440px de largura. Os cortes são do VIEWPORT
// (`min-[…]` e `max-[760px]`), não de container: estas telas ficam fora do shell. `text-*` vem antes de
// `leading-*` (o twMerge descarta o contrário). Servidor, sem estado.
//
// `className` vai na coluna; `titleClassName` e `leadClassName` sobrescrevem o `h1` e a frase (a página do
// convite indisponível, por exemplo, usa 64px em qualquer largura a partir de 760px).
type AuthHeroProps = {
  title: string;
  lead?: ReactNode;
  className?: string;
  titleClassName?: string;
  leadClassName?: string;
};

export function AuthHero({
  title,
  lead,
  className,
  titleClassName,
  leadClassName,
}: AuthHeroProps) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-[18px]", className)}>
      <h1
        className={cn(
          "font-heading text-[44px] leading-[0.95] font-black tracking-[-0.04em] text-balance min-[760px]:text-[64px] min-[960px]:text-[84px]",
          titleClassName,
        )}
      >
        {title}
      </h1>
      {lead ? (
        <p
          className={cn(
            "max-w-[440px] text-base leading-[1.45] text-pretty text-muted-foreground min-[760px]:text-[19px]",
            leadClassName,
          )}
        >
          {lead}
        </p>
      ) : null}
    </div>
  );
}
