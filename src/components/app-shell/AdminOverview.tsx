import { Clock, Layers, ListChecks, MapPin, Users } from "lucide-react";

import {
  HubSectorDots,
  HubTeamAside,
} from "@/components/admin/hub/AdminHubAsides";
import { AdminHubCard } from "@/components/admin/hub/AdminHubCard";
import { HUB_GRID_CLASS } from "@/components/admin/hub/hubGrid";
import { PageHero } from "@/components/app-shell/PageHero";
import { db } from "@/db";
import { getAdminHubExtras } from "@/features/admin/hub";
import { getAdminOverviewCounts } from "@/features/admin/overview";
import { requireAdmin } from "@/lib/auth/session";
import { pluralize } from "@/lib/plural";

// O hub de /admin: o hero e um cartão por cadastro. Só orquestra: lê as contagens e o que o desenho acrescenta
// (as cores dos setores e os avatares da equipe), em paralelo, e entrega aos cartões de `components/admin/hub`.
// "Primeiro acesso" é nenhum setor ATIVO (a contagem é de ativos: setores só inativos contam como nenhum): o
// cartão Setores vira o convite para começar e Turnos e Itens avisam que dependem de um setor.
export async function AdminOverview() {
  await requireAdmin();
  const [counts, hub] = await Promise.all([
    getAdminOverviewCounts(db, new Date()),
    getAdminHubExtras(db),
  ]);

  const firstAccess = counts.sectors === 0;
  const needsSector = firstAccess ? "Precisa de um setor" : undefined;
  const active = (n: number) => (n === 1 ? "ativo" : "ativos");

  return (
    <div className="flex flex-col">
      <PageHero
        title="Administração"
        subtitle="Cadastros que a passagem de turno usa."
        className="pt-7 pb-11 max-md:pb-8"
      />
      <ul aria-label="Cadastros" className={HUB_GRID_CLASS}>
        <AdminHubCard
          href="/admin/equipe"
          title="Equipe"
          description="Pessoas, papéis e convites."
          icon={Users}
          count={counts.people}
          unit={counts.people === 1 ? "pessoa ativa" : "pessoas ativas"}
          nameSuffix={
            counts.pendingInvites > 0
              ? pluralize(
                  counts.pendingInvites,
                  "convite pendente",
                  "convites pendentes",
                )
              : undefined
          }
          wide
        >
          <HubTeamAside
            personIds={hub.teamIds}
            pendingInvites={counts.pendingInvites}
          />
        </AdminHubCard>
        <AdminHubCard
          href="/admin/setores"
          title="Setores"
          description="Onde cada pessoa trabalha."
          icon={Layers}
          count={counts.sectors}
          unit={active(counts.sectors)}
          inverted={firstAccess}
          tag={firstAccess ? "Comece aqui" : undefined}
        >
          <HubSectorDots colors={hub.sectorColors} />
        </AdminHubCard>
        <AdminHubCard
          href="/admin/turnos"
          title="Turnos"
          description="Horários de cada setor."
          icon={Clock}
          count={counts.shifts}
          unit={active(counts.shifts)}
          tag={needsSector}
        />
        <AdminHubCard
          href="/admin/itens"
          title="Itens"
          description="O que se conta na passagem."
          icon={ListChecks}
          count={counts.items}
          unit={active(counts.items)}
          tag={needsSector}
        />
        <AdminHubCard
          href="/admin/destinos"
          title="Destinos"
          description="Para onde os pedidos vão."
          icon={MapPin}
          count={counts.destinations}
          unit={active(counts.destinations)}
        />
      </ul>
    </div>
  );
}
