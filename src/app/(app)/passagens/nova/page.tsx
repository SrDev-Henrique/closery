import type { Metadata } from "next";
import { Suspense } from "react";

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

function PageSkeleton() {
  return (
    <div className="flex flex-col gap-6 pt-6 max-md:pt-3">
      <div className="flex flex-col gap-3.5">
        <Skeleton className="h-[72px] w-80 max-md:h-11" />
        <Skeleton className="h-5 w-96 max-w-full" />
      </div>
      <Skeleton className="h-48 w-full rounded-[32px]" />
      <Skeleton className="h-80 w-full rounded-[32px]" />
    </div>
  );
}
