import { cn } from "cn";
import type { ReactNode } from "react";

// Composição das telas de acesso dentro do `<main>` do layout `(auth)` (uma coluna flex de até 1120px).
// Os cortes são do VIEWPORT (estas telas ficam fora do shell): 960px (duas colunas → uma) e 760px
// (celular). `max-[760px]` é "abaixo de 760" (o Tailwind gera `width < 760px`) e fecha a conta com o
// `min-[760px]`; o `max-[759px]` do README deixaria o viewport de exatos 759px sem nenhum dos dois.
// Servidor, sem estado.
//
// O padding fica aqui (dentro do máximo de 1120px, como no protótipo: o texto começa em 40px do
// container). Em uma coluna a página fica alinhada ao topo (`24px 40px 48px`, `8px 16px 32px` no
// celular); em duas, `0 40px 64px` e centralizada na vertical (`my-auto` no `<main>` flex).

/** Duas colunas a partir de 960px (`minmax(0,1fr) minmax(0,460px)`, gap 64, itens centrados na vertical);
 *  abaixo, UMA coluna de `minmax(0,520px)` alinhada à esquerda e ao topo (gap 32; 24 no celular).
 *  Filhos, na ordem: a coluna de texto (`AuthHero`) e o cartão (`AuthCard`): a ordem do DOM é a ordem de
 *  leitura e de foco nas duas disposições. */
export function AuthColumns({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid w-full grid-cols-[minmax(0,520px)] gap-8 px-10 pt-6 pb-12",
        "max-[760px]:gap-6 max-[760px]:px-4 max-[760px]:pt-2 max-[760px]:pb-8",
        "min-[960px]:my-auto min-[960px]:grid-cols-[minmax(0,1fr)_minmax(0,460px)] min-[960px]:items-center min-[960px]:gap-16 min-[960px]:pt-0 min-[960px]:pb-16",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Coluna única para os estados sem cartão de formulário (convite indisponível, link incompleto, conta
 *  criada, senha alterada): largura máxima de 560px centrada no `<main>` (`className="max-w-[720px]"`
 *  para a de 720), gap 28 entre os blocos (o twMerge aceita `gap-[22px]` no `className`), alinhada ao topo
 *  abaixo de 760px e centralizada na vertical a partir dele. Os paddings são os de `AuthColumns`. */
export function AuthSingleColumn({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-[560px] flex-col gap-7 px-10 pt-6 pb-12",
        "max-[760px]:px-4 max-[760px]:pt-2 max-[760px]:pb-8",
        "min-[760px]:my-auto min-[960px]:pt-0 min-[960px]:pb-16",
        className,
      )}
    >
      {children}
    </div>
  );
}
