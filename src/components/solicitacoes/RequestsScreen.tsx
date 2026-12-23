import Link from "next/link";
import type { ReactNode } from "react";

import {
  EMPTY_CARD_ACTION_CLASS,
  EmptyCard,
} from "@/components/app-shell/EmptyCard";
import { PageHero } from "@/components/app-shell/PageHero";
import { SectorPicker } from "@/components/passagens/SectorPicker";
import { db } from "@/db";
import { isAdmin } from "@/features/authz/authz";
import { todayInSaoPaulo } from "@/features/handovers/saoPaulo";
import { resolveScreenSector } from "@/features/handovers/screenSector";
import { resolveHandoverSector } from "@/features/handovers/sectorChoice";
import {
  getRequestFormChoices,
  listFilterDestinations,
  listFilterItems,
  listRequestCreators,
} from "@/features/requests/choices";
import type { RequestFilterChoices } from "@/features/requests/filterOptions";
import { BOARD_MAX_LIMIT, DESTINATION_OTHER } from "@/features/requests/limits";
import { getRequestGroups, listRequestTable } from "@/features/requests/lists";
import {
  buildRequestsHref,
  closedWindowApplies,
  filtersActive,
  moreHref,
  parseRequestFilters,
  type RequestFilters,
  viewHrefs,
} from "@/features/requests/requestFilters";
import { BOARD_STATUSES } from "@/features/requests/status";
import {
  boardSummary,
  cancelledSummary,
  tableSummary,
} from "@/features/requests/text";
import type { RequestGroups, RequestStatus } from "@/features/requests/types";
import { viewNote } from "@/features/requests/viewNote";
import { requireUser } from "@/lib/auth/session";
import { avatarUrl } from "@/lib/avatarUrl";
import { REQUEST_STATUSES } from "@/lib/requestStatuses";
import {
  hrefQuery,
  paginationParams,
  type SearchParams,
} from "@/lib/searchParams";

import { NewRequestDialog } from "./NewRequestDialog";
import { RequestBoard } from "./RequestBoard";
import {
  RequestFiltersBar,
  RequestFiltersMobileButton,
} from "./RequestFiltersBar";
import { RequestFiltersSheet, type SeeTotal } from "./RequestFiltersSheet";
import { RequestList } from "./RequestList";
import {
  ClearRequestFiltersButton,
  RequestsPendingArea,
  RequestsScope,
} from "./RequestsScope";
import { RequestTable } from "./RequestTable";
import { RequestViewSwitcher } from "./RequestViewSwitcher";

type RequestsScreenProps = {
  searchParams: Promise<SearchParams>;
};

const TITLE = "Solicitações";

// Distâncias do protótipo (medidas.md §1; as mesmas de Passagens). A tela é uma coluna sem `gap`: cada bloco leva a
// margem de topo, e um bloco ausente (operador sem seletor) não deixa gap fantasma. O topo (28; 12 no celular) é o
// `pt-7` do hero.
const AFTER_HERO = "mt-7 max-md:mt-5"; // descrição → seletor de setor (28; 20 no celular)
const BEFORE_FILTERS = "mt-8 max-md:mt-6"; // seletor (ou descrição) → busca (32; 24 no celular)

/**
 * O invólucro de todos os estados da tela (com lista, sem setor, setor inativo, nenhum setor): o mesmo hero com o mesmo
 * padding, para a tela não pular ao trocar de estado. A ação (Nova solicitação) fica à direita do título.
 */
function Shell({
  subtitle,
  action,
  children,
}: {
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col">
      <PageHero
        title={TITLE}
        subtitle={subtitle}
        action={action}
        className="pt-7"
      />
      {children}
    </div>
  );
}

function moreHrefs(
  groups: RequestGroups,
  filters: RequestFilters,
  extras: { sector?: string },
): Record<RequestStatus, string | null> {
  const result: Record<RequestStatus, string | null> = {
    requested: null,
    in_transit: null,
    delivered: null,
    cancelled: null,
  };
  for (const status of REQUEST_STATUSES) {
    const group = groups[status];
    result[status] =
      group.rows.length < group.total && group.limit < BOARD_MAX_LIMIT
        ? moreHref(filters, status, extras)
        : null;
  }
  return result;
}

// O total do "Ver N" vem dos totais do servidor (agregados no SQL), nunca de `rows.length`.
function sumTotals(
  groups: RequestGroups,
  statuses: readonly RequestStatus[],
): number {
  return statuses.reduce((sum, status) => sum + groups[status].total, 0);
}

export async function RequestsScreen({ searchParams }: RequestsScreenProps) {
  const actor = await requireUser();
  const params = await searchParams;
  const now = new Date();
  const today = todayInSaoPaulo(now);
  const parsed = parseRequestFilters(params, today);
  const admin = isAdmin(actor);

  // Admin escolhe o setor (ou "Todos os setores", sem cookie); operador usa o
  // próprio setor e nunca vê o seletor.
  const screen = await resolveScreenSector(db, actor, {
    url: params.setor,
    allowAll: true,
  });
  if (screen.kind === "none") {
    return (
      <Shell>
        <div data-slot="requests-empty" className={AFTER_HERO}>
          <EmptyCard
            title="Nenhum setor ativo."
            description="Cadastre ou reative um setor para usar as solicitações."
            avatarSrc={avatarUrl("vazio-lilac")}
            copy="relaxed"
            action={
              <Link href="/admin/setores" className={EMPTY_CARD_ACTION_CLASS}>
                Ir para Setores
              </Link>
            }
          />
        </div>
      </Shell>
    );
  }
  if (screen.kind === "missing" || screen.kind === "inactive") {
    return (
      <Shell>
        <div data-slot="requests-empty" className={AFTER_HERO}>
          <EmptyCard
            title="Seu setor está inativo."
            description="Peça a um administrador para reativá-lo."
            avatarSrc={avatarUrl("vazio-lilac")}
            copy="relaxed"
          />
        </div>
      </Shell>
    );
  }

  const { sectorId, sectorParam, sectors, cookie } = screen;

  // O destino escolhido entra na lista mesmo além do teto de escolhas (P56); "outro" não é um destino da lista.
  const selectedDestination =
    parsed.destination === DESTINATION_OTHER ? null : parsed.destination;
  const [creators, destinations, items] = await Promise.all([
    listRequestCreators(db, actor, sectorId),
    listFilterDestinations(db, selectedDestination),
    listFilterItems(db, actor, sectorId, parsed.itemId),
  ]);

  // Quem criou, destino e item que o seletor não sabe mostrar viram "todos"
  // antes da consulta ("outro" é uma opção fixa, sempre vale; o item vale se
  // existe no escopo, mesmo além do teto de escolhas).
  const filters: RequestFilters = {
    ...parsed,
    creatorId: creators.some((person) => person.id === parsed.creatorId)
      ? parsed.creatorId
      : null,
    destination:
      parsed.destination === DESTINATION_OTHER ||
      destinations.some((entry) => entry.id === parsed.destination)
        ? parsed.destination
        : null,
    itemId: items.some((entry) => entry.id === parsed.itemId)
      ? parsed.itemId
      : null,
  };
  const extras = sectorParam === null ? {} : { sector: sectorParam };
  // O seletor leva o query dos filtros já validados (sem o setor): o servidor
  // o reinterpreta ao trocar de setor (P45).
  const picker: ReactNode =
    sectorParam === null ? null : (
      <SectorPicker
        sectors={sectors}
        selectedId={sectorParam}
        path="/solicitacoes"
        allowAll
        query={hrefQuery(buildRequestsHref(filters))}
        layout="fit"
      />
    );
  const showSector = admin && sectorId === null;

  const formSectors = showSector ? sectors : null;
  // A linha do setor no título do diálogo só quando ele não tem o campo Setor.
  const formSector =
    screen.kind === "sector"
      ? { name: screen.sectorName, color: screen.sectorColor }
      : null;
  const initialSectorId =
    sectorId ??
    (() => {
      const first = resolveHandoverSector(sectors, { url: undefined, cookie });
      return first.kind === "sector" ? first.sector.id : "";
    })();
  const choices = await getRequestFormChoices(
    db,
    showSector ? sectors.map((entry) => entry.id) : [initialSectorId],
  );

  const input = { sectorId, filters };
  const table =
    filters.view === "table"
      ? await listRequestTable(db, actor, input, now)
      : null;
  const groups =
    table === null ? await getRequestGroups(db, actor, input, now) : null;

  const closedWindow = closedWindowApplies(filters);
  // A visão que aparece: o Quadro não tem coluna de Canceladas, então com
  // Status = Cancelada a Lista ocupa o lugar dele (corpo e seletor concordam).
  const shownView =
    table === null && filters.status === "cancelled" ? "list" : filters.view;
  // Com Status = Cancelada fora da Tabela os três primeiros totais são zero: o subtítulo conta só as canceladas.
  const subtitle =
    table !== null
      ? tableSummary(table.total)
      : groups === null
        ? undefined
        : filters.status === "cancelled"
          ? cancelledSummary(groups.cancelled.total, closedWindow)
          : boardSummary(
              {
                requested: groups.requested.total,
                in_transit: groups.in_transit.total,
                delivered: groups.delivered.total,
              },
              closedWindow,
            );
  const empty =
    table !== null
      ? table.total === 0
      : groups !== null &&
        REQUEST_STATUSES.every((status) => groups[status].total === 0);

  const hrefs = viewHrefs(filters, extras);

  // As escolhas do sheet e das pílulas. Em "Todos os setores" o item de nome repetido leva o setor no rótulo.
  const filterChoices: RequestFilterChoices = {
    destinations,
    creators,
    items,
    allSectors: showSector,
  };
  // "Ver N solicitações": o total da visão que aparece. Sem `visao` as duas visões vão no DOM, então os dois totais
  // (Quadro: as três colunas; Lista: os quatro grupos) e a CSS escolhe (SE-E23).
  let seeTotal: SeeTotal = 0;
  if (table !== null) {
    seeTotal = table.total;
  } else if (groups !== null) {
    const board = sumTotals(groups, BOARD_STATUSES);
    const list = sumTotals(groups, REQUEST_STATUSES);
    seeTotal =
      shownView === null
        ? { board, list }
        : shownView === "board"
          ? board
          : list;
  }

  let body: ReactNode;
  if (empty) {
    body = filtersActive(filters) ? (
      <EmptyCard
        title="Nenhuma solicitação com esses filtros."
        description="Mude ou limpe os filtros para ver mais."
        avatarSrc={avatarUrl("vazio-lilac")}
        copy="relaxed"
        action={<ClearRequestFiltersButton variant="pill" />}
      />
    ) : (
      <EmptyCard
        title="Nenhuma solicitação para mostrar."
        description={
          table !== null
            ? "Use “Nova solicitação” para criar uma."
            : "Aparecem aqui as abertas e as entregues ou canceladas nos últimos 30 dias. Use “Nova solicitação” para criar uma."
        }
        avatarSrc={avatarUrl("vazio-lilac")}
        copy="relaxed"
      />
    );
  } else if (table !== null) {
    body = (
      <RequestTable
        page={table}
        showSector={showSector}
        pageParams={paginationParams(buildRequestsHref(filters, extras))}
      />
    );
  } else if (groups !== null) {
    const more = moreHrefs(groups, filters, extras);
    const board = (
      <RequestBoard
        groups={groups}
        moreHrefs={more}
        showSector={showSector}
        closedWindow={closedWindow}
      />
    );
    const list = (
      <RequestList
        groups={groups}
        moreHrefs={more}
        showSector={showSector}
        closedWindow={closedWindow}
      />
    );
    // Sem `visao` o servidor não sabe a largura: as duas visões vão no DOM e o
    // CSS mostra a Lista abaixo de md e o Quadro de md em diante.
    body =
      shownView === "board" ? (
        board
      ) : shownView === "list" ? (
        list
      ) : (
        <>
          <div className="hidden md:block">{board}</div>
          <div className="md:hidden">{list}</div>
        </>
      );
  }

  // Sem `visao` o servidor não sabe a largura: dois seletores, um por largura (só CSS, pela classe do invólucro), cada
  // um com a nota da própria visão.
  const switchers =
    shownView === null ? (
      <>
        <RequestViewSwitcher
          current="list"
          hrefs={hrefs}
          note={viewNote("list", closedWindow)}
          className="md:hidden"
        />
        <RequestViewSwitcher
          current="board"
          hrefs={hrefs}
          note={viewNote("board", closedWindow)}
          className="hidden md:flex"
        />
      </>
    ) : (
      <RequestViewSwitcher
        current={shownView}
        hrefs={hrefs}
        note={viewNote(shownView, closedWindow)}
      />
    );

  return (
    <RequestsScope filters={filters} extras={extras}>
      <Shell
        subtitle={subtitle}
        action={
          <div className="flex items-center gap-2">
            <RequestFiltersMobileButton />
            <NewRequestDialog
              trigger="hero"
              sectors={formSectors}
              sector={formSector}
              initialSectorId={initialSectorId}
              choices={choices}
              originRef={null}
            />
          </div>
        }
      >
        {picker && (
          <div data-slot="requests-picker" className={AFTER_HERO}>
            {picker}
          </div>
        )}
        <div data-slot="requests-filters" className={BEFORE_FILTERS}>
          <RequestFiltersBar choices={filterChoices} />
        </div>
        <div data-slot="requests-view" className="mt-4">
          {switchers}
        </div>
        <div data-slot="requests-body" className="mt-5">
          <RequestsPendingArea>{body}</RequestsPendingArea>
        </div>
        <RequestFiltersSheet
          choices={filterChoices}
          seeTotal={seeTotal}
          today={today}
        />
      </Shell>
    </RequestsScope>
  );
}
