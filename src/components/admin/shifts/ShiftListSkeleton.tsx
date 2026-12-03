import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

// O esqueleto da lista de turnos, com a mesma grade do cartão real: o nome e o horário à esquerda e, à direita,
// os dois círculos de ↑ ↓ e as duas ações (no celular elas descem para baixo do nome, como na lista real).
// Servidor: só desenha.
export function ShiftListSkeleton({ rows = 4 }: { rows?: number }) {
  const keys = Array.from({ length: rows }, (_, index) => `turno-${index}`);

  return (
    <Card variant="panel" className="py-1.5 max-md:py-1">
      <ul aria-busy="true" aria-label="Carregando" className="flex flex-col">
        {keys.map((key) => (
          <li
            key={key}
            className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-border py-4 first:border-t-0"
          >
            <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-2">
              <Skeleton className="h-5 w-32 max-w-full" />
              <Skeleton className="h-4 w-40 max-w-full" />
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="size-9 rounded-full max-md:size-11" />
              <Skeleton className="size-9 rounded-full max-md:size-11" />
              <Skeleton className="h-10 w-[70px] rounded-full max-md:h-11" />
              <Skeleton className="h-10 w-[93px] rounded-full max-md:h-11" />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
