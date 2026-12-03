import { SectionTitle } from "@/components/dashboard/SectionTitle";
import { Skeleton } from "@/components/ui/skeleton";

// Carregando é esqueleto, nunca zero: o título do bloco já aparece e a forma
// dele fica reservada. `stats` é o bloco dos tiles de número (Passagens e Solicitações: três tiles
// de raio 26); `cards` é o das duas colunas de cartões de raio 30 (Controles e Estoque). O corte de
// 900px é o da área útil (o container `main`), como nos blocos.
export function DashboardBlockSkeleton({
  title,
  shape = "stats",
}: {
  title: string;
  shape?: "stats" | "cards";
}) {
  return (
    <section
      aria-busy="true"
      aria-label={title}
      className="flex flex-col gap-4.5"
    >
      <SectionTitle title={title} />
      {shape === "stats" ? (
        <div className="grid grid-cols-3 gap-2.5 max-md:grid-cols-2">
          <Skeleton className="h-33 w-full rounded-4xl" />
          <Skeleton className="h-33 w-full rounded-4xl" />
          <Skeleton className="h-33 w-full rounded-4xl max-md:hidden" />
        </div>
      ) : (
        <div className="grid gap-4 @min-[900px]/main:grid-cols-2">
          <Skeleton className="h-96 w-full rounded-[30px]" />
          <Skeleton className="h-96 w-full rounded-[30px] @max-[899px]/main:hidden" />
        </div>
      )}
    </section>
  );
}

// A forma do cabeçalho do `PageHero`: o `h1` grande (72px, 60 com área útil abaixo de 900 e 44 no
// celular, vezes 0,95), a pílula de exportar (círculo no celular), a linha do período e o segmented
// de 48px. O seletor de setor (só do admin) não entra: o fallback não sabe o papel.
function DashboardHeroSkeleton() {
  return (
    <section
      data-slot="skeleton-hero"
      className="flex flex-col gap-6 pt-7 pb-11 max-md:pt-3 max-md:pb-8"
    >
      <div className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-3">
          <Skeleton
            data-slot="skeleton-title"
            className="h-[68px] w-72 max-w-full rounded-2xl md:@max-[899px]/main:h-[57px] max-md:h-[42px] max-md:w-52"
          />
          <Skeleton
            data-slot="skeleton-export"
            className="h-12 w-40 flex-none rounded-full max-md:w-12"
          />
        </div>
        <Skeleton
          data-slot="skeleton-period-label"
          className="h-[26px] w-64 max-w-full"
        />
      </div>
      <Skeleton
        data-slot="skeleton-period"
        className="h-12 w-[360px] max-w-full rounded-full max-md:w-full"
      />
    </section>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="flex flex-col">
      <DashboardHeroSkeleton />
      <div className="flex flex-col gap-14">
        <DashboardBlockSkeleton title="Passagens" />
        <DashboardBlockSkeleton title="Controles" shape="cards" />
        <DashboardBlockSkeleton title="Estoque" shape="cards" />
        <DashboardBlockSkeleton title="Solicitações" />
      </div>
    </div>
  );
}
