import { CadastroHeroSkeleton } from "@/components/admin/CadastroSkeleton";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { INVITE_GRID_CLASS, PEOPLE_COLUMNS_CLASS } from "./teamGrid";

// O título de uma seção com o contador (a mesma altura do `h2` de 32px e o círculo de 28).
function HeadingSkeleton({ width }: { width: string }) {
  return (
    <div className="flex items-center gap-3">
      <Skeleton className={cn("h-[38px] rounded-xl max-md:h-8", width)} />
      <Skeleton className="size-7 rounded-full" />
    </div>
  );
}

const INVITE_KEYS = ["convite-1", "convite-2"];
const PERSON_KEYS = ["pessoa-1", "pessoa-2", "pessoa-3", "pessoa-4"];

// O esqueleto de `/admin/equipe`, com a mesma grade da tela real para a página não pular quando ela chega: o hero,
// a grade de cartões de convite e a tabela de pessoas (a mesma `PEOPLE_COLUMNS_CLASS` da linha). Servidor: só
// desenha.
export function TeamSkeleton() {
  return (
    <div className="flex flex-col">
      <CadastroHeroSkeleton />
      <div className="flex flex-col gap-12 max-md:gap-10">
        <section className="flex flex-col gap-5">
          <HeadingSkeleton width="w-72" />
          <ul
            aria-busy="true"
            aria-label="Carregando convites"
            className={INVITE_GRID_CLASS}
          >
            {INVITE_KEYS.map((key) => (
              <li
                key={key}
                className="flex flex-wrap items-center gap-x-4 gap-y-3.5 rounded-[26px] bg-card py-[18px] pr-[18px] pl-5"
              >
                <Skeleton className="size-11 flex-none rounded-full" />
                <div className="flex min-w-0 flex-1 basis-60 flex-col gap-2">
                  <Skeleton className="h-5 w-40 max-w-full" />
                  <Skeleton className="h-[18px] w-56 max-w-full" />
                </div>
                <Skeleton className="h-10 w-[142px] rounded-full max-md:h-11" />
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-5">
          <HeadingSkeleton width="w-40" />
          <Card variant="panel" className="gap-0 py-2 max-md:py-1">
            <ul
              aria-busy="true"
              aria-label="Carregando pessoas"
              className="flex flex-col"
            >
              {PERSON_KEYS.map((key) => (
                <li
                  key={key}
                  className={cn(
                    "grid grid-cols-1 gap-y-3 border-t border-border py-4 first:border-t-0 @min-[1000px]/main:items-center",
                    PEOPLE_COLUMNS_CLASS,
                  )}
                >
                  <div className="flex items-center gap-3.5">
                    <Skeleton className="size-11 flex-none rounded-[15px]" />
                    <div className="flex flex-col gap-1.5">
                      <Skeleton className="h-5 w-40" />
                      <Skeleton className="h-[18px] w-52 max-w-full" />
                    </div>
                  </div>
                  <Skeleton className="h-[26px] w-48 max-md:ml-[58px]" />
                  <div className="flex gap-2 max-md:ml-[58px] @min-[1000px]/main:justify-end">
                    <Skeleton className="h-10 w-[70px] rounded-full max-md:h-11" />
                    <Skeleton className="h-10 w-[102px] rounded-full max-md:h-11" />
                    <Skeleton className="h-10 w-[92px] rounded-full max-md:h-11" />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      </div>
    </div>
  );
}
