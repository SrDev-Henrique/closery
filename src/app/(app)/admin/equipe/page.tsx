import { Suspense } from "react";

import { TeamAdmin } from "@/components/admin/team/TeamAdmin";
import { TeamSkeleton } from "@/components/admin/team/TeamSkeleton";

// Sem `metadata` de propósito (T12 da Fase 1): o <title> sairia antes do portão.
// O <h1> fica dentro do Suspense, em TeamAdmin, depois de requireAdmin().
export default function TeamPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<TeamSkeleton />}>
      <TeamAdmin searchParams={searchParams} />
    </Suspense>
  );
}
