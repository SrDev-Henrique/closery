import { Suspense } from "react";

import {
  CadastroHeroSkeleton,
  SectorTabsSkeleton,
} from "@/components/admin/CadastroSkeleton";
import { ShiftListSkeleton } from "@/components/admin/shifts/ShiftListSkeleton";
import { ShiftsAdmin } from "@/components/admin/shifts/ShiftsAdmin";

// Sem `metadata` de propósito (o <title> sairia antes do portão) e com o <h1>
// dentro do Suspense: quem não é admin vê "Página não encontrada" e nada mais.
export default function ShiftsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ShiftsAdmin searchParams={searchParams} />
    </Suspense>
  );
}

// A mesma grade da tela real: o hero (com o respiro menor), as abas de setor e o cartão da lista.
function PageSkeleton() {
  return (
    <div className="flex flex-col">
      <CadastroHeroSkeleton className="pb-6 max-md:pb-5" />
      <SectorTabsSkeleton />
      <div className="mt-9 max-md:mt-8">
        <ShiftListSkeleton />
      </div>
    </div>
  );
}
