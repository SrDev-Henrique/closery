import type { Metadata } from "next";
import { Suspense } from "react";

import { HandoverHistory } from "@/components/passagens/HandoverHistory";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Passagens" };

// A leitura da sessão e do banco vive dentro do <Suspense> (Cache Components).
export default function HandoversHistoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <HandoverHistory searchParams={searchParams} />
    </Suspense>
  );
}

function PageSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-[68px] w-72 rounded-2xl" />
        <Skeleton className="h-6 w-full max-w-md" />
      </div>
      <Skeleton className="h-12 w-full max-w-lg rounded-full" />
      <div className="flex gap-2.5">
        <Skeleton className="h-11 w-[330px] rounded-full" />
        <Skeleton className="h-11 w-48 rounded-full" />
        <Skeleton className="h-11 w-48 rounded-full" />
      </div>
      <div className="flex flex-col gap-7">
        {[0, 1].map((group) => (
          <div key={group} className="flex flex-col gap-3">
            <Skeleton className="h-7 w-48" />
            <div className="flex flex-col gap-3.5 rounded-[28px] bg-card p-1.5">
              {[0, 1, 2].map((row) => (
                <Skeleton
                  key={row}
                  className="mx-3.5 h-[72px] rounded-[18px]"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
