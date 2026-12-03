import { Suspense } from "react";

import { AdminHubSkeleton } from "@/components/admin/hub/AdminHubSkeleton";
import { AdminOverview } from "@/components/app-shell/AdminOverview";

// Sem `metadata` de propósito: o <title> sai antes do portão e diria
// "Administração | Closery" ao operador (T12). O título visível fica dentro do
// Suspense: quem não é admin vê "Página não encontrada" sem ver "Administração"
// piscar antes (spec §4.1: não revelar o que existe).
export default function AdminPage() {
  return (
    <Suspense fallback={<AdminHubSkeleton />}>
      <AdminOverview />
    </Suspense>
  );
}
