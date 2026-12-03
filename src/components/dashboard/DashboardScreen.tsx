import Link from "next/link";
import { Suspense } from "react";

import { CadastroEmpty } from "@/components/admin/CadastroEmpty";
import { PageHero } from "@/components/app-shell/PageHero";
import { DashboardBlockBoundary } from "@/components/dashboard/DashboardBlockBoundary";
import { DashboardBlockSkeleton } from "@/components/dashboard/DashboardBlockSkeleton";
import { DashboardControls } from "@/components/dashboard/DashboardControls";
import { DashboardPassages } from "@/components/dashboard/DashboardPassages";
import { DashboardPeriodPicker } from "@/components/dashboard/DashboardPeriodPicker";
import { DashboardRequests } from "@/components/dashboard/DashboardRequests";
import { DashboardStock } from "@/components/dashboard/DashboardStock";
import { ExportCsvLink } from "@/components/dashboard/ExportCsvLink";
import { SectorPicker } from "@/components/passagens/SectorPicker";
import { buttonVariants } from "@/components/ui/button";
import { db } from "@/db";
import { linkExtras } from "@/features/dashboard/links";
import {
  buildDashboardHref,
  dashboardExportHref,
  formatPeriodLabel,
} from "@/features/dashboard/period";
import { resolveDashboardScope } from "@/features/dashboard/scope";
import { requireUser } from "@/lib/auth/session";
import { hrefQuery, type SearchParams } from "@/lib/searchParams";

type DashboardScreenProps = {
  searchParams: Promise<SearchParams>;
};

const TITLE = "Dashboard";

// O topo do protótipo: padding 28/44 (12/32 no celular) e 24 entre as partes (o período escrito, o setor e o
// período). O `pt-7` e o `max-md:pt-3` (este vem do PageHero) dão o 28 e o 12 de cima. Os estados sem bloco
// usam o mesmo topo, para a tela não pular ao trocar de estado.
const HERO_CLASS = "gap-6 pt-7 pb-11 max-md:pb-8";

export async function DashboardScreen({ searchParams }: DashboardScreenProps) {
  const actor = await requireUser();
  const params = await searchParams;
  const now = new Date();
  const resolved = await resolveDashboardScope(db, actor, params, now);

  if (resolved.kind === "none") {
    return (
      <div className="flex flex-col">
        <PageHero title={TITLE} className={HERO_CLASS} />
        <CadastroEmpty
          title="Nenhum setor ativo."
          description="Cadastre ou reative um setor para ver o dashboard."
          action={
            <Link
              href="/admin/setores"
              className={buttonVariants({ size: "pill-dialog" })}
            >
              Ir para Setores
            </Link>
          }
        />
      </div>
    );
  }
  if (resolved.kind === "inactive") {
    return (
      <div className="flex flex-col">
        <PageHero title={TITLE} className={HERO_CLASS} />
        <CadastroEmpty
          title="Seu setor está inativo."
          description="Peça a um administrador para reativá-lo."
        />
      </div>
    );
  }

  const { scope, sectors } = resolved;
  const extras = linkExtras(scope.sectorParam);
  // O limite de cada bloco remonta quando o período ou o setor mudam: o
  // catchError só limpa o erro quando muda o pathname, e ?periodo=/?setor= não
  // mudam o pathname.
  const blockKey = buildDashboardHref(scope.period, extras);

  return (
    <div className="flex flex-col">
      <PageHero
        title={TITLE}
        subtitle={formatPeriodLabel(scope.period, scope.today)}
        action={
          <ExportCsvLink href={dashboardExportHref(scope.period, extras)} />
        }
        className={HERO_CLASS}
      >
        {scope.sectorParam !== null && sectors.length > 0 && (
          <SectorPicker
            sectors={sectors}
            selectedId={scope.sectorParam}
            path="/dashboard"
            allowAll
            query={hrefQuery(buildDashboardHref(scope.period))}
            layout="fit"
          />
        )}
        <DashboardPeriodPicker
          key={blockKey}
          period={scope.period}
          today={scope.today}
          sectorParam={scope.sectorParam}
        />
      </PageHero>
      <div className="flex flex-col gap-14">
        <DashboardBlockBoundary key={`Passagens:${blockKey}`} title="Passagens">
          <Suspense fallback={<DashboardBlockSkeleton title="Passagens" />}>
            <DashboardPassages actor={actor} scope={scope} now={now} />
          </Suspense>
        </DashboardBlockBoundary>
        <DashboardBlockBoundary key={`Controles:${blockKey}`} title="Controles">
          <Suspense
            fallback={
              <DashboardBlockSkeleton title="Controles" shape="cards" />
            }
          >
            <DashboardControls actor={actor} scope={scope} />
          </Suspense>
        </DashboardBlockBoundary>
        <DashboardBlockBoundary key={`Estoque:${blockKey}`} title="Estoque">
          <Suspense
            fallback={<DashboardBlockSkeleton title="Estoque" shape="cards" />}
          >
            <DashboardStock actor={actor} scope={scope} />
          </Suspense>
        </DashboardBlockBoundary>
        <DashboardBlockBoundary
          key={`Solicitações:${blockKey}`}
          title="Solicitações"
        >
          <Suspense fallback={<DashboardBlockSkeleton title="Solicitações" />}>
            <DashboardRequests actor={actor} scope={scope} now={now} />
          </Suspense>
        </DashboardBlockBoundary>
      </div>
    </div>
  );
}
