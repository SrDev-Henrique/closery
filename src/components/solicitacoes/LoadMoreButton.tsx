"use client";

import { useRouter } from "next/navigation";
import { useOptimistic } from "react";

import { useScopedTransition } from "@/components/app-shell/TransitionScope";
import { Button } from "@/components/ui/button";

type Variant = "column" | "list";

// A pele de cada variante, com as classes inteiras (o Tailwind só gera o que aparece escrito). `list` é
// a da Lista (botão de contorno e contador na mesma linha, à esquerda); `column` é a do Quadro: botão de 44 no fundo do cartão (sem a borda
// transparente, que encolheria o fundo para 42) e o contador mono de 12.
const LOOK = {
  list: {
    wrapper: "flex flex-row items-center gap-3.5 px-1",
    variant: "outline",
    button: "",
    counter: "text-xs text-muted-foreground tabular-nums",
  },
  column: {
    wrapper: "flex flex-col items-center gap-1.5 pt-1 pb-1.5",
    variant: "surface",
    button:
      "h-11 border-0 px-5 font-heading text-[14px] leading-[normal] font-bold hover:bg-card hover:brightness-110",
    counter:
      "font-mono text-xs leading-[normal] font-medium text-muted-foreground tabular-nums",
  },
} as const;

// "Carregar mais" cresce o limite da coluna pela URL (?mais_<status>=N) sem
// rolar a página; `shown de total` vem do servidor. Continua um botão com
// `router.replace` (e não um `Link`, P50 item 2): um `Link` não participaria da
// transição, e a coluna não ficaria a .6. Dentro do `RequestsScope` a
// transição é a da tela inteira (a mesma do filtro, da busca e do setor);
// fora dele (testes, outras telas) é uma transição local, como antes.
export function LoadMoreButton({
  href,
  shown,
  total,
  variant = "list",
}: {
  href: string;
  shown: number;
  total: number;
  variant?: Variant;
}) {
  const router = useRouter();
  const [pending, startTransition] = useScopedTransition();
  // `true` só enquanto a transição deste clique dura (o valor otimista volta sozinho): só o botão
  // clicado diz "Carregando…"; os outros, e o de um filtro pendente, só ficam desabilitados.
  const [clicked, setClicked] = useOptimistic(false);
  const look = LOOK[variant];

  return (
    <div className={look.wrapper}>
      <Button
        type="button"
        variant={look.variant}
        disabled={pending}
        className={look.button}
        onClick={() =>
          startTransition(() => {
            setClicked(true);
            router.replace(href, { scroll: false });
          })
        }
      >
        {clicked ? "Carregando…" : "Carregar mais"}
      </Button>
      <p aria-live="polite" className={look.counter}>
        {shown} de {total}
      </p>
    </div>
  );
}
