import { SECTOR_GRID_CLASS } from "@/components/admin/sectors/sectorGrid";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

// O esqueleto da grade de setores, com a mesma grade e o mesmo cartão da tela real (bloco da cor de 132, duas
// linhas de contexto e as duas ações): a página não pula quando a lista chega. Servidor: só desenha.
export function SectorGridSkeleton({ count = 3 }: { count?: number }) {
  const keys = Array.from({ length: count }, (_, index) => `setor-${index}`);

  return (
    <ul aria-busy="true" aria-label="Carregando" className={SECTOR_GRID_CLASS}>
      {keys.map((key) => (
        <li key={key} className="flex">
          <Card variant="panel" className="h-full w-full gap-[18px] p-2.5 pb-5">
            <Skeleton className="h-[132px] rounded-[22px]" />
            <div className="flex flex-col gap-2 px-2.5">
              <Skeleton className="h-[18px] w-32" />
              <Skeleton className="h-[18px] w-44" />
            </div>
            <div className="flex gap-2 px-2.5">
              <Skeleton className="h-10 flex-1 rounded-full max-md:h-11" />
              <Skeleton className="h-10 flex-1 rounded-full max-md:h-11" />
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}
