import { RailLayout } from "@/components/app-shell/RailLayout";
import { Skeleton } from "@/components/ui/skeleton";

// Esqueleto do resumo (`/passagens/[id]`): a mesma grade do `RailLayout` (hero, cartão do setor,
// três cartões e o rail) para a página não pular ao carregar (spec §6.6). Alturas do protótipo
// em 1440: cartão do setor 329, próximo turno 182, solicitações ~200, itens 150, rail ~270.
// Sem texto e sem o seletor de setor (PF-E6).
export function HandoverDetailSkeleton() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3.5 pt-6 max-md:pt-3">
        <Skeleton className="h-9 w-28 rounded-full max-md:h-11" />
        <Skeleton className="h-[72px] w-80 max-md:h-11" />
        <Skeleton className="h-5 w-96 max-w-full" />
      </div>
      <RailLayout
        railBelow="stack"
        rail={<Skeleton className="h-[270px] w-full rounded-[28px]" />}
      >
        <div className="flex min-w-0 flex-col gap-4">
          <Skeleton className="h-[329px] w-full rounded-[32px]" />
          <Skeleton className="h-[182px] w-full rounded-[32px]" />
          <Skeleton className="h-[200px] w-full rounded-[32px]" />
          <Skeleton className="h-[150px] w-full rounded-[32px]" />
        </div>
      </RailLayout>
    </div>
  );
}
