import Link from "next/link";

import { EmptyState } from "@/components/admin/EmptyState";
import { SectionTitle } from "@/components/dashboard/SectionTitle";
import { StockTrendChart } from "@/components/dashboard/StockTrendChart";
import { Card, CardTitle } from "@/components/ui/card";
import { db } from "@/db";
import { type Authz, isAdmin } from "@/features/authz/authz";
import { lastCountHref } from "@/features/dashboard/links";
import { dashboardQueryOf } from "@/features/dashboard/period";
import { getStockData } from "@/features/dashboard/stock";
import type { DashboardScope } from "@/features/dashboard/types";
import { formatDateBR } from "@/features/handovers/saoPaulo";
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
        <EmptyState
          title="Nenhum item de estoque."
          description="Os itens de estoque do setor aparecem aqui."
          action={
            isAdmin(actor)
              ? { label: "Ir para Itens", href: "/admin/itens" }
              : undefined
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
                {item.last === null ? (
                  <p className="mt-3 text-sm text-muted-foreground">
                    Sem contagem
                  </p>
                ) : (
                  <>
                    <Link
                      href={lastCountHref(item.last.handoverId)}
                      className="mt-3 flex w-fit items-baseline gap-2 underline-offset-4 hover:underline max-md:min-h-11"
                    >
                      <span className="font-heading text-[46px] leading-none font-black tracking-[-0.035em] tabular-nums">
                        {formatInteger(item.last.quantity)}
                      </span>{" "}
                      <span className="text-base text-muted-foreground">
                        {item.last.unit}
                      </span>
                    </Link>
                    <p className="mt-2 text-[13.5px] text-muted-foreground">
                      {`Contado em ${formatDateBR(item.last.operationalDate)}, ${item.last.shiftName}`}
                      {item.lastBeforePeriod ? " · antes do período" : ""}
                    </p>
                  </>
                )}
                <div className="mt-5">
                  <StockTrendChart
                    label={item.name}
                    unit={item.unit}
                    points={item.points}
                  />
                </div>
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
