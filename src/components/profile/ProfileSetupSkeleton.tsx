import { Skeleton } from "@/components/ui/skeleton";

// O esqueleto da tela de primeiro acesso: a mesma grade da tela real (prévia de 340 e os dois cartões)
// e o rodapé, para a página não pular quando a sessão e a lista de combinações chegam.
export function ProfileSetupSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-1 flex-col">
      <div className="mx-auto w-full max-w-[1080px] flex-1 px-10 pb-12 max-md:px-4">
        <div className="grid grid-cols-1 items-start gap-4 min-[980px]:grid-cols-[340px_minmax(0,1fr)]">
          <Skeleton className="h-[142px] rounded-[34px] min-[980px]:h-[470px]" />
          <div className="flex min-w-0 flex-col gap-4">
            <Skeleton className="h-[330px] rounded-[30px]" />
            <Skeleton className="h-[170px] rounded-[30px]" />
          </div>
        </div>
      </div>
      <div className="border-t border-border bg-background">
        <div className="mx-auto flex w-full max-w-[1080px] items-center justify-end px-10 py-4 max-md:px-4 max-md:pt-3 max-md:pb-4">
          <Skeleton className="h-[52px] w-[210px] rounded-full max-md:w-full" />
        </div>
      </div>
    </div>
  );
}
