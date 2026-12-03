import { CalendarClock, Send } from "lucide-react";
import Link from "next/link";

import { CadastroEmpty } from "@/components/admin/CadastroEmpty";
import { SITUATION_CHART } from "@/components/dashboard/chartColors";
import { SectionTitle } from "@/components/dashboard/SectionTitle";
import { SituationDonut } from "@/components/dashboard/SituationDonut";
import { StatLink, type StatTone } from "@/components/dashboard/StatLink";
import { SITUATION_STYLE } from "@/components/passagens/HandoverStatusBadge";
import { buttonVariants } from "@/components/ui/button";
import { db } from "@/db";
import type { Authz } from "@/features/authz/authz";
import { linkExtras, passagesListHref } from "@/features/dashboard/links";
import { getPassagesData } from "@/features/dashboard/passages";
import { dashboardQueryOf } from "@/features/dashboard/period";
import type { DashboardScope } from "@/features/dashboard/types";
import type { HistorySituation } from "@/features/handovers/status";

// Os rótulos no plural do bloco; o selo da lista que o link abre diz o mesmo
// no singular. Ordem fixa da entidade (a do donut). O tom do tile é o do selo da situação; o texto do
// centro do donut tem a mesma cor do traço do arco (classe literal: o Tailwind só gera o que lê inteiro).
const SITUATIONS: readonly {
  situation: HistorySituation;
  label: string;
  tone: StatTone;
  textClass: string;
}[] = [
  {
    situation: "confirmed",
    label: "Confirmadas",
    tone: "success",
    textClass: "text-success-foreground",
  },
  {
    situation: "awaiting",
    label: "Aguardando recebimento",
    tone: "info",
    textClass: "text-info-foreground",
  },
  {
    situation: "unconfirmed",
    label: "Não confirmadas",
    tone: "warning",
    textClass: "text-warning-foreground",
  },
  {
    situation: "missing",
    label: "Sem passagem",
    tone: "muted",
    textClass: "text-muted-foreground",
  },
];

export async function DashboardPassages({
  actor,
  scope,
  now,
}: {
  actor: Authz;
  scope: DashboardScope;
  now: Date;
}) {
  const data = await getPassagesData(db, actor, dashboardQueryOf(scope), now);
  const extras = linkExtras(scope.sectorParam);
  const { period } = scope;

  return (
    <section
      aria-labelledby="dashboard-passages-title"
      className="flex flex-col gap-4.5"
    >
      <SectionTitle id="dashboard-passages-title" title="Passagens" />
      {data.expected === 0 && data.listed === 0 ? (
        // O vazio das listas de cadastro (cartão `panel`, botão primário em pílula). A ação abre a lista
        // de passagens do mesmo período e setor, a que este bloco conta.
        <CadastroEmpty
          title="Nenhum turno encerrado no período."
          description="Os números aparecem quando um turno do período termina ou uma passagem é entregue."
          action={
            <Link
              href={passagesListHref(period, "all", extras)}
              className={buttonVariants({ size: "pill-dialog" })}
            >
              Ver as passagens
            </Link>
          }
        />
      ) : (
        <div className="grid items-stretch gap-4 @min-[1020px]/main:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <ul
            aria-label="Números das passagens"
            className="grid grid-cols-3 gap-2.5 max-md:grid-cols-2"
          >
            <li>
              <StatLink
                label="Esperadas"
                value={data.expected}
                href={passagesListHref(period, "expected", extras)}
                icon={CalendarClock}
                caption="turnos já encerrados"
              />
            </li>
            <li>
              <StatLink
                label="Entregues"
                value={data.delivered}
                href={passagesListHref(period, "delivered", extras)}
                icon={Send}
                caption="entregues ou confirmadas"
              />
            </li>
            {SITUATIONS.map(({ situation, label, tone }) => (
              <li key={situation}>
                <StatLink
                  tone={tone}
                  label={label}
                  value={data[situation]}
                  href={passagesListHref(period, situation, extras)}
                  icon={SITUATION_STYLE[situation].icon}
                />
              </li>
            ))}
          </ul>
          <SituationDonut
            className="h-full"
            title="Situação das passagens"
            legendLabel="Legenda da situação das passagens"
            total={data.listed}
            totalHref={passagesListHref(period, "all", extras)}
            emptyText="Nenhuma passagem entregue nem turno encerrado no período."
            slices={SITUATIONS.map(({ situation, label, textClass }) => {
              const Icon = SITUATION_STYLE[situation].icon;
              return {
                key: situation,
                label,
                value: data[situation],
                href: passagesListHref(period, situation, extras),
                strokeClass: SITUATION_CHART[situation].stroke,
                dotClass: SITUATION_CHART[situation].dot,
                textClass,
                icon: <Icon aria-hidden="true" className="size-4 shrink-0" />,
              };
            })}
          />
        </div>
      )}
    </section>
  );
}
