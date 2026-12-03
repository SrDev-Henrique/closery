import { MapPin } from "lucide-react";

import { CadastroEmpty } from "@/components/admin/CadastroEmpty";
import { DestinationCreateDialog } from "@/components/admin/destinations/DestinationCreateDialog";
import { DestinationRowActions } from "@/components/admin/destinations/DestinationRowActions";
import { InactiveBadge } from "@/components/admin/InactiveBadge";
import { Pagination } from "@/components/admin/Pagination";
import { PageHero } from "@/components/app-shell/PageHero";
import { Card } from "@/components/ui/card";
import { db } from "@/db";
import { listDestinations } from "@/features/admin/destinations";
import { parsePage } from "@/features/admin/pagination";
import { requireAdmin } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

type DestinationsAdminProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function DestinationsAdmin({
  searchParams,
}: DestinationsAdminProps) {
  await requireAdmin();
  const params = await searchParams;
  const data = await listDestinations(db, { page: parsePage(params.pagina) });

  return (
    <div className="flex flex-col">
      <PageHero
        title="Destinos"
        subtitle="Para onde os pedidos de material vão. Valem para todos os setores."
        backHref="/admin"
        backLabel="Administração"
        action={<DestinationCreateDialog />}
        className="pb-11 max-md:pb-8"
      >
        <DestinationCreateDialog trigger="hero-mobile" />
      </PageHero>

      <div className="flex flex-col gap-6">
        {data.total === 0 ? (
          <CadastroEmpty
            title="Nenhum destino ainda."
            description="Crie o primeiro destino, por exemplo o almoxarifado. Sem destino, ninguém consegue abrir uma solicitação."
            action={<DestinationCreateDialog trigger="empty" />}
          />
        ) : (
          <Card variant="panel" className="py-1.5 max-md:py-1">
            <ul className="flex flex-col">
              {data.rows.map((row) => (
                <li
                  key={row.id}
                  className="flex min-h-[76px] flex-wrap items-center gap-x-4 gap-y-3 border-t border-border py-3.5 first:border-t-0"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "grid size-11 flex-none place-items-center rounded-full bg-accent",
                      row.active
                        ? "text-foreground"
                        : "text-muted-foreground opacity-50",
                    )}
                  >
                    <MapPin className="size-[19px]" strokeWidth={2.2} />
                  </span>
                  <div className="flex min-w-0 flex-[1_1_180px] flex-col gap-[3px]">
                    <span className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "text-base leading-[normal] font-semibold break-words",
                          !row.active && "text-muted-foreground",
                        )}
                      >
                        {row.name}
                      </span>
                      {!row.active && <InactiveBadge />}
                    </span>
                    {!row.active && (
                      <span className="text-[13.5px] leading-[normal] text-muted-foreground">
                        Não aparece em novas solicitações. As antigas continuam
                        com ele.
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 max-md:ml-15">
                    <DestinationRowActions destination={row} />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <Pagination
          page={data.page}
          pageCount={data.pageCount}
          pathname="/admin/destinos"
          params={{}}
        />
      </div>
    </div>
  );
}
