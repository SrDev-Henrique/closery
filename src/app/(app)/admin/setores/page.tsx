import { Suspense } from "react";

import { CadastroHeroSkeleton } from "@/components/admin/CadastroSkeleton";
import { SectorGridSkeleton } from "@/components/admin/sectors/SectorGridSkeleton";
import { SectorsAdmin } from "@/components/admin/sectors/SectorsAdmin";

// Sem `metadata` de propósito (o <title> sairia antes do portão) e com o <h1>
// dentro do Suspense: o operador vê "Página não encontrada" sem ver "Setores".
export default function SetoresPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SectorsAdmin searchParams={props.searchParams} />
    </Suspense>
  );
}

// A mesma grade da tela real: o hero e a grade de cartões.
function PageSkeleton() {
  return (
    <div className="flex flex-col">
      <CadastroHeroSkeleton />
      <SectorGridSkeleton />
    </div>
  );
}
