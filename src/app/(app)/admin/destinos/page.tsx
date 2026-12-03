import { Suspense } from "react";

import {
  CadastroHeroSkeleton,
  CadastroListSkeleton,
} from "@/components/admin/CadastroSkeleton";
import { DestinationsAdmin } from "@/components/admin/destinations/DestinationsAdmin";

// Sem `metadata` de propósito (o <title> sairia antes do portão) e com o <h1>
// dentro do Suspense: o operador vê "Página não encontrada" sem ver "Destinos".
export default function DestinosPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DestinationsAdmin searchParams={props.searchParams} />
    </Suspense>
  );
}

// A mesma grade da tela real: o hero e o cartão da lista.
function PageSkeleton() {
  return (
    <div className="flex flex-col">
      <CadastroHeroSkeleton />
      <CadastroListSkeleton />
    </div>
  );
}
