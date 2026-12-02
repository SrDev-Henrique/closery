import type { Metadata } from "next";
import { Suspense } from "react";

import { RailLayout } from "@/components/app-shell/RailLayout";
import { NewHandover } from "@/components/passagens/NewHandover";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Nova passagem" };

export default function NewHandoverPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewHandover searchParams={props.searchParams} />
    </Suspense>
  );
}

// A mesma grade da tela real (NewHandover): coluna com gap de 24, hero com o pt-6 e, no `RailLayout`, o
// cartão do setor e dois cartões na coluna principal e os dois cartões do rail (as alturas são as
// medidas no protótipo a 1440: 198, 382, 359, 269 e 188; 252 no celular, com o turno e a data
// empilhados). Sem o seletor de setor (PF-E6: o fallback do Suspense não sabe o papel) e sem a barra
// fixa: a página não pula quando o conteúdo chega. A altura do título segue o h1 (72, 60 com área útil
// abaixo de 900 e 44 no celular, vezes 0,95).
function PageSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3.5 pt-6 max-md:pt-3">
        <Skeleton
          data-slot="skeleton-title"
          className="h-[68px] w-80 max-w-full rounded-2xl md:@max-[899px]/main:h-[57px] max-md:h-[42px]"
        />
        <Skeleton
          data-slot="skeleton-description"
          className="h-[26px] w-full max-w-lg"
        />
      </section>
      <RailLayout
        rail={
          <>
            <Skeleton
              data-slot="skeleton-rail-card"
              className="h-[269px] rounded-[28px]"
            />
            <Skeleton
              data-slot="skeleton-rail-card"
              className="h-[188px] rounded-[28px]"
            />
          </>
        }
      >
        <Skeleton
          data-slot="skeleton-sector-card"
          className="h-[198px] rounded-[32px] max-md:h-[252px]"
        />
        <Skeleton
          data-slot="skeleton-card"
          className="h-[382px] rounded-[32px]"
        />
        <Skeleton
          data-slot="skeleton-card"
          className="h-[359px] rounded-[32px]"
        />
      </RailLayout>
    </div>
  );
}
