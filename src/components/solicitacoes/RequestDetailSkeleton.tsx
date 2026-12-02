import { Skeleton } from "@/components/ui/skeleton";

import { RequestDetailBody } from "./RequestDetailBody";

// `h1` de 60 com a área útil ≥ 900, 48 abaixo e 36 abaixo de 860 de viewport (SF-E3): classes inteiras.
const H1_LINE_LONG = "h-9 w-4/5 md:h-12 @min-[900px]/main:h-[60px]";
const H1_LINE_SHORT = "h-9 w-1/2 md:h-12 @min-[900px]/main:h-[60px]";

function ActionsSkeleton() {
  return (
    <>
      <Skeleton className="h-[29px] w-36" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-[52px] w-full rounded-full" />
        <Skeleton className="h-[52px] w-full rounded-full" />
      </div>
    </>
  );
}

function DataSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      {["h-3.5 w-16", "h-3.5 w-24", "h-3.5 w-20", "h-3.5 w-28"].map((label) => (
        <div key={label} className="flex flex-col gap-1.5">
          <Skeleton className={label} />
          <Skeleton className="h-[21px] w-40 max-w-full" />
        </div>
      ))}
    </div>
  );
}

function ItemsSkeleton() {
  return (
    <>
      <Skeleton className="h-8 w-28" />
      <Skeleton className="h-[175px] w-full rounded-[22px]" />
    </>
  );
}

function TimelineSkeleton() {
  return (
    <>
      <Skeleton className="h-[29px] w-40" />
      <div className="flex flex-col gap-5">
        {["h-5 w-3/4", "h-5 w-2/3"].map((phrase) => (
          <div key={phrase} className="flex gap-3.5">
            <Skeleton className="size-[30px] shrink-0 rounded-full" />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5 pt-1">
              <Skeleton className={phrase} />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function CommentsSkeleton() {
  return (
    <>
      <Skeleton className="h-8 w-48" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-[89px] w-full rounded-3xl" />
        <Skeleton className="h-[89px] w-full rounded-3xl" />
      </div>
      <Skeleton className="h-[208px] w-full rounded-3xl" />
    </>
  );
}

function PageSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col">
      <header className="flex flex-col gap-[18px] pt-5 pb-9 max-md:pt-2 max-md:pb-6">
        <Skeleton className="h-11 w-[213px] max-w-full rounded-full" />
        <div className="flex max-w-[880px] flex-col gap-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <Skeleton className="h-[30px] w-[150px] rounded-full" />
            <Skeleton className="h-[17px] w-[148px]" />
          </div>
          <div className="flex flex-col gap-1">
            <Skeleton className={H1_LINE_LONG} />
            <Skeleton className={H1_LINE_SHORT} />
          </div>
          <div className="flex flex-col gap-2">
            <Skeleton className="h-[18px] w-full" />
            <Skeleton className="h-[18px] w-2/3" />
          </div>
        </div>
      </header>
      <RequestDetailBody
        actions={<ActionsSkeleton />}
        data={<DataSkeleton />}
        items={<ItemsSkeleton />}
        timeline={<TimelineSkeleton />}
        comments={<CommentsSkeleton />}
      />
    </div>
  );
}

function SheetSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-7">
      {/* O espaço dos selos da barra (o `RequestDetail variant="sheet"` preenche o mesmo): ao lado do "Fechar" real. */}
      <div
        data-slot="request-sheet-status"
        className="flex items-center gap-1.5"
      >
        <Skeleton className="h-7 w-[150px] rounded-full" />
        <Skeleton className="h-4 w-24" />
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-10 w-[220px] max-w-full rounded-full" />
      </div>
      <Skeleton className="h-[132px] w-full rounded-3xl" />
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-16" />
        <Skeleton className="h-[132px] w-full rounded-[22px]" />
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-11 w-full rounded-full" />
      </div>
      <div className="flex flex-col gap-3.5">
        <Skeleton className="h-6 w-36" />
        {["h-5 w-3/4", "h-5 w-2/3"].map((phrase) => (
          <div key={phrase} className="flex gap-3.5">
            <Skeleton className="size-7 shrink-0 rounded-full" />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <Skeleton className={phrase} />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-[84px] w-full rounded-[22px]" />
        <Skeleton className="h-[170px] w-full rounded-3xl" />
      </div>
    </div>
  );
}

// Esqueleto com o formato do detalhe, por pele (SF-E23): `page` é o cabeçalho e a grade da página (o
// `RequestDetailBody`: dois cartões à esquerda e três à direita, raio 30); `sheet` é a coluna única do
// preview. Só blocos (sem texto), `aria-busy`; o `@detalhe` passa `layout="sheet"`.
export function RequestDetailSkeleton({
  layout = "page",
}: {
  layout?: "page" | "sheet";
}) {
  return layout === "sheet" ? <SheetSkeleton /> : <PageSkeleton />;
}
