import type { Metadata } from "next";
import { Suspense } from "react";

import { RequestsScreen } from "@/components/solicitacoes/RequestsScreen";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Solicitações" };

// A leitura da sessão e do banco vive dentro do <Suspense> (Cache Components).
export default function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <RequestsScreen searchParams={searchParams} />
    </Suspense>
  );
}

// A mesma grade da tela real (RequestsScreen), para o título não pular quando a tela chega: coluna sem `gap`,
// hero com pt-7 (12 no celular) e gap de 14, e a margem de cada bloco no lugar das mesmas classes (busca
// a 32 do subtítulo, 24 no celular; visão a 16 da busca; colunas a 20 da visão). Sem o seletor de setor
// (PF-E6): o fallback do Suspense não sabe o papel, e o operador, que mais usa a tela, nunca o vê; o admin
// o vê entrar. A altura do título segue o h1 (72, 60 com área útil abaixo de 900 e 44 no celular, vezes
// 0,95). "Nova solicitação" é a pílula de 188×48 do desktop e, no celular, os dois círculos de 48 (filtros
// e nova); a pílula "Filtros" é só do desktop. Mobile: só a primeira coluna (a tela abre na Lista).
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
            data-slot="skeleton-new-request"
            className="h-12 w-[188px] flex-none rounded-full max-md:hidden"
          />
          <div
            data-slot="skeleton-actions"
            className="flex flex-none gap-2 md:hidden"
          >
            <Skeleton className="size-12 rounded-full" />
            <Skeleton className="size-12 rounded-full" />
          </div>
        </div>
        <Skeleton
          data-slot="skeleton-description"
          className="h-[26px] w-full max-w-lg max-md:h-[52px]"
        />
      </section>
      <div
        data-slot="skeleton-search-row"
        className="mt-8 flex flex-wrap items-center gap-2.5 max-md:mt-6"
      >
        <Skeleton
          data-slot="skeleton-search"
          className="h-11 w-[300px] rounded-full max-md:h-12 max-md:w-full"
        />
        <Skeleton
          data-slot="skeleton-filters"
          className="h-11 w-[94px] rounded-full max-md:hidden"
        />
      </div>
      <div
        data-slot="skeleton-view-row"
        className="mt-4 flex items-center justify-between gap-3"
      >
        <Skeleton
          data-slot="skeleton-view"
          className="h-12 w-[390px] max-w-full rounded-full max-md:w-full"
        />
        <Skeleton
          data-slot="skeleton-view-note"
          className="h-[17px] w-72 max-md:hidden"
        />
      </div>
      <div
        data-slot="skeleton-board"
        className="mt-5 grid grid-cols-3 gap-3.5 max-md:grid-cols-1"
      >
        <Skeleton data-slot="skeleton-column" className="h-64 rounded-[30px]" />
        <Skeleton
          data-slot="skeleton-column"
          className="h-64 rounded-[30px] max-md:hidden"
        />
        <Skeleton
          data-slot="skeleton-column"
          className="h-64 rounded-[30px] max-md:hidden"
        />
      </div>
    </div>
  );
}
