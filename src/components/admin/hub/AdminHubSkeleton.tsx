import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { HUB_GRID_CLASS, HUB_WIDE_CLASS } from "./hubGrid";

const CARDS = [
  { key: "equipe", wide: true },
  { key: "setores", wide: false },
  { key: "turnos", wide: false },
  { key: "itens", wide: false },
  { key: "destinos", wide: false },
] as const;

// O esqueleto de `/admin`, com a mesma grade da tela real para a página não pular quando ela chega: o hero sem
// voltar (`pt-7`, `pb-11`; 12 e 32 no celular, o `h1` de 72, 60 com a área útil abaixo de 900 e 44 no celular,
// vezes 0,95) e a grade dos cinco cartões (o da Equipe com 2 colunas): o círculo do ícone, o número, o título e a
// descrição. Servidor: só desenha; não mostra título nem link, o que é do administrador não aparece antes do portão.
export function AdminHubSkeleton() {
  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-3.5 pt-7 pb-11 max-md:pt-3 max-md:pb-8">
        <Skeleton className="h-[68px] w-[29rem] max-w-full rounded-2xl max-md:h-[42px] md:@max-[899px]/main:h-[57px]" />
        <Skeleton className="h-[26px] w-full max-w-sm" />
      </div>
      <ul
        aria-busy="true"
        aria-label="Carregando cadastros"
        className={HUB_GRID_CLASS}
      >
        {CARDS.map((card) => (
          <li
            key={card.key}
            className={cn("flex", card.wide && HUB_WIDE_CLASS)}
          >
            <div className="flex min-h-[230px] flex-1 flex-col gap-7 rounded-[30px] bg-card p-6 max-md:min-h-0">
              <Skeleton className="size-12 rounded-full" />
              <div className="mt-auto flex flex-col gap-1.5">
                <Skeleton className="h-[52px] w-28" />
                <Skeleton className="mt-1.5 h-7 w-32" />
                <Skeleton className="h-[21px] w-44 max-w-full" />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
