import type { Metadata } from "next";
import { Suspense } from "react";

import { HandoverHistory } from "@/components/passagens/HandoverHistory";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Passagens" };

// A leitura da sessão e do banco vive dentro do <Suspense> (Cache Components).
export default function HandoversHistoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <HandoverHistory searchParams={searchParams} />
    </Suspense>
  );
}

// A mesma grade da tela real (HandoverHistory): coluna sem `gap`, hero com pt-7 (12 no celular) e gap de
// 14, e a margem de cada bloco no lugar das mesmas classes (barra mt-8, resumo mt-6, lista pt-4), para o
// título não pular quando a tela chega. Sem o seletor de setor (PF-E6): o fallback do Suspense não sabe o
// papel, e o operador, que mais usa a tela, nunca o vê; o admin o vê entrar. A altura do título segue o
// h1 (72, 60 com área útil abaixo de 900 e 44 no celular, vezes 0,95); o círculo do botão de filtros é
// só do celular e a barra só de 860 para cima.
function PageSkeleton() {
  return (
    <div className="flex flex-col">
      <section className="flex flex-col gap-3.5 pt-7 max-md:pt-3">
        <div className="flex items-center justify-between gap-3">
          <Skeleton
            data-slot="skeleton-title"
            className="h-[68px] w-72 max-w-full rounded-2xl md:@max-[899px]/main:h-[57px] max-md:h-[42px] max-md:w-52"
          />
          <Skeleton
            data-slot="skeleton-filters-button"
            className="size-12 flex-none rounded-full md:hidden"
          />
        </div>
        <Skeleton
          data-slot="skeleton-description"
          className="h-[26px] w-full max-w-lg max-md:h-[52px]"
        />
      </section>
      <div
        data-slot="skeleton-bar"
        className="mt-8 flex flex-wrap items-center gap-2.5 max-md:hidden"
      >
        <Skeleton className="h-11 w-[330px] rounded-full" />
        <Skeleton className="h-11 w-[199px] rounded-full" />
        <Skeleton className="h-11 w-[181px] rounded-full" />
        <Skeleton className="h-11 w-[156px] rounded-full" />
      </div>
      <div
        data-slot="skeleton-summary"
        className="mt-6 flex items-baseline justify-between gap-2"
      >
        <Skeleton className="h-[17px] w-56 max-w-full" />
        <Skeleton className="h-[19px] w-24" />
      </div>
      <div data-slot="skeleton-list" className="pt-4">
        <div className="flex flex-col gap-7">
          {[0, 1].map((group) => (
            <div
              key={group}
              data-slot="skeleton-group"
              className="flex flex-col gap-3"
            >
              <Skeleton
                data-slot="skeleton-group-header"
                className="ml-1 h-[27px] w-48"
              />
              <div
                data-slot="skeleton-card"
                className="rounded-[28px] bg-card p-1.5"
              >
                {[0, 1, 2].map((row) => (
                  <div
                    key={row}
                    data-slot="skeleton-row"
                    className="mx-3.5 border-t border-border py-3.5 first:border-t-0"
                  >
                    <Skeleton className="h-11 w-full rounded-[15px]" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
