import { Skeleton } from "@/components/ui/skeleton";

// O esqueleto da tela de Configuração: a mesma divisão da tela real (barra lateral de 340 com o stepper e a
// pessoa, e a coluna com o cabeçalho, o título e o rodapé), para a página não pular quando a sessão e os
// dados chegam. Só desenho: nenhum texto da pessoa.
export function OnboardingSkeleton() {
  return (
    <div aria-busy="true" className="flex h-full min-h-0">
      <div className="flex w-[340px] flex-none flex-col justify-between gap-6 px-4 pt-[22px] pb-4 max-md:hidden">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3.5 px-2">
            <Skeleton className="h-7 w-28" />
            <Skeleton className="h-8 w-60" />
            <Skeleton className="h-12 w-full" />
          </div>
          <Skeleton className="h-[330px] rounded-[28px]" />
        </div>
        <Skeleton className="h-[68px] rounded-3xl" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="h-[76px] flex-none" />
        <div className="mx-auto w-full max-w-[880px] flex-1 px-10 pb-12 max-md:px-4">
          <Skeleton className="mb-5 h-14 w-full rounded-3xl md:hidden" />
          <div className="flex flex-col gap-3.5 pt-5 pb-7 max-md:pt-1 max-md:pb-5">
            <Skeleton className="h-7 w-32 rounded-full max-md:hidden" />
            <Skeleton className="h-[64px] w-[320px] max-w-full max-md:h-[42px]" />
            <Skeleton className="h-6 w-[420px] max-w-full" />
          </div>
          <Skeleton className="h-[260px] rounded-[30px]" />
        </div>
        <div className="flex-none border-t border-border bg-background">
          <div className="mx-auto flex w-full max-w-[880px] items-center justify-end px-10 py-4 max-md:px-4 max-md:pt-3 max-md:pb-4">
            <Skeleton className="h-[52px] w-[170px] rounded-full max-md:w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
