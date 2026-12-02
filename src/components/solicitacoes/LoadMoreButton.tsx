"use client";

import { useRouter } from "next/navigation";
import { useOptimistic } from "react";

import { useScopedTransition } from "@/components/app-shell/TransitionScope";
import { Button } from "@/components/ui/button";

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
}: {
  href: string;
  shown: number;
  total: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useScopedTransition();
  // `true` só enquanto a transição deste clique dura (o valor otimista volta sozinho): só o botão
  // clicado diz "Carregando…"; os outros, e o de um filtro pendente, só ficam desabilitados.
  const [clicked, setClicked] = useOptimistic(false);

  return (
    <div className="flex flex-col items-center gap-1">
      <Button
        type="button"
        variant="outline"
        disabled={pending}
        onClick={() =>
          startTransition(() => {
            setClicked(true);
            router.replace(href, { scroll: false });
          })
        }
      >
        {clicked ? "Carregando…" : "Carregar mais"}
      </Button>
      <p
        aria-live="polite"
        className="text-xs text-muted-foreground tabular-nums"
      >
        {shown} de {total}
      </p>
    </div>
  );
}
