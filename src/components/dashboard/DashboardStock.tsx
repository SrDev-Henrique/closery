import Link from "next/link";

import { CadastroEmpty } from "@/components/admin/CadastroEmpty";
import { SectionTitle } from "@/components/dashboard/SectionTitle";
import { StockTrendChart } from "@/components/dashboard/StockTrendChart";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { db } from "@/db";
import { type Authz, isAdmin } from "@/features/authz/authz";
import { lastCountHref } from "@/features/dashboard/links";
import { dashboardQueryOf } from "@/features/dashboard/period";
import { getStockData } from "@/features/dashboard/stock";
import type { DashboardScope } from "@/features/dashboard/types";
import { formatInteger } from "@/lib/numberFormat";

const ALL_SECTORS_HINT = " Escolha um setor para ver todos.";

export async function DashboardStock({
  actor,
  scope,
}: {
  actor: Authz;
  scope: DashboardScope;
}) {
  const data = await getStockData(db, actor, dashboardQueryOf(scope));

  return (
    <section
      aria-labelledby="dashboard-stock-title"
      className="flex flex-col gap-4.5"
    >
      <SectionTitle
        id="dashboard-stock-title"
        title="Estoque"
        description="Última contagem de cada item e a evolução no período."
      />
      {data.items.length === 0 ? (
        <CadastroEmpty
          title="Nenhum item de estoque."
          description="Os itens de estoque do setor aparecem aqui."
          action={
            isAdmin(actor) ? (
              <Link
                href="/admin/itens"
                className={buttonVariants({ size: "pill-dialog" })}
              >
                Ir para Itens
              </Link>
            ) : undefined
          }
        />
      ) : (
        <ul className="grid gap-4 @min-[900px]/main:grid-cols-2">
          {data.items.map((item) => (
            <li key={item.itemId} className="min-w-0">
              <Card
                variant="panel"
                className="h-full gap-0 [--card-spacing:--spacing(5.5)] max-md:[--card-spacing:--spacing(5.5)]"
              >
                <div className="flex items-baseline justify-between gap-2.5">
                  <CardTitle className="min-w-0 text-[17px] leading-[normal] font-bold">
                    {item.name}
                  </CardTitle>
                  <p className="shrink-0 text-right font-mono text-xs leading-[normal] font-medium text-muted-foreground">
                    {item.unit}
                    {scope.showSector ? ` · ${item.sectorName}` : ""}
                  </p>
                </div>
                <StockTrendChart
                  average={item.average}
                  beforePeriod={item.lastBeforePeriod}
                  label={item.name}
                  last={
                    item.last
                      ? {
                          quantity: item.last.quantity,
                          unit: item.last.unit,
                          operationalDate: item.last.operationalDate,
                          shiftName: item.last.shiftName,
                          href: lastCountHref(item.last.handoverId),
                        }
                      : null
                  }
                  points={item.points}
                  unit={item.unit}
                />
              </Card>
            </li>
          ))}
        </ul>
      )}
      {data.totalItems > data.items.length && (
        <p className="text-xs text-muted-foreground">
          {`Mostrando ${formatInteger(data.items.length)} de ${formatInteger(data.totalItems)} itens.`}
          {scope.showSector ? ALL_SECTORS_HINT : ""}
        </p>
      )}
    </section>
  );
}
