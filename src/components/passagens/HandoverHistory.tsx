import Link from "next/link";
import type { ReactNode } from "react";

import { Pagination } from "@/components/admin/Pagination";
import {
  EMPTY_CARD_ACTION_CLASS,
  EmptyCard,
} from "@/components/app-shell/EmptyCard";
import { PageHero } from "@/components/app-shell/PageHero";
import { HistoryDayGroup } from "@/components/passagens/HistoryDayGroup";
import { HistoryFilters } from "@/components/passagens/HistoryFilters";
import { HistoryFiltersMobile } from "@/components/passagens/HistoryFiltersMobile";
import {
  ClearFiltersButton,
  HistoryPendingArea,
  HistoryScope,
} from "@/components/passagens/HistoryScope";
import { SectorPicker } from "@/components/passagens/SectorPicker";
import { db } from "@/db";
import { OPERATION_PAGE_SIZE, parsePage } from "@/features/admin/pagination";
import { isAdmin } from "@/features/authz/authz";
import { listHandoverHistory } from "@/features/handovers/history";
import {
  listHistoryItems,
  listHistoryShifts,
} from "@/features/handovers/historyChoices";
import {
  type HistoryFilters as AppliedFilters,
  buildHistoryHref,
  parseHistoryFilters,
} from "@/features/handovers/historyFilters";
import { groupHistoryByDay } from "@/features/handovers/historyPresentation";
import { MAX_DAYS_BACK } from "@/features/handovers/limits";
import {
  addDays,
  formatDateBR,
  todayInSaoPaulo,
} from "@/features/handovers/saoPaulo";
import { resolveScreenSector } from "@/features/handovers/screenSector";
import type {
  HistoryItemChoice,
  HistoryShiftChoice,
} from "@/features/handovers/types";
import { requireUser } from "@/lib/auth/session";
import { avatarUrl } from "@/lib/avatarUrl";
import { pluralize } from "@/lib/plural";
import {
  hrefQuery,
  paginationParams,
  type SearchParams,
} from "@/lib/searchParams";

type HandoverHistoryProps = {
  searchParams: Promise<SearchParams>;
};

const TITLE = "Passagens";
const DESCRIPTION =
  "Histórico de passagens de turno, do dia mais recente ao mais antigo.";

// Distâncias do protótipo (medidas.md e medidas-fechamento.md §9; spec §6.1). A tela é uma coluna sem
// `gap`: cada bloco leva a sua margem de topo, e um bloco ausente (operador sem seletor) ou escondido
// (a barra, no celular) não deixa gap fantasma. O topo (28 / 12 no celular) é o `pt-7` do hero.
const AFTER_HERO = "mt-7 max-md:mt-5"; // descrição → seletor (28; 20 no celular)

/**
 * O invólucro de todos os estados da tela (com lista, sem setor, setor inativo, nenhum setor): o mesmo
 * hero com o mesmo padding, para a tela não pular ao trocar de estado.
 */
function Shell({
  action,
  children,
}: {
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col">
      <PageHero
        title={TITLE}
        subtitle={DESCRIPTION}
        action={action}
        className="pt-7"
      />
      {children}
    </div>
  );
}

export async function HandoverHistory({ searchParams }: HandoverHistoryProps) {
  const actor = await requireUser();
  const params = await searchParams;
  const now = new Date();
  const today = todayInSaoPaulo(now);
  const filters = parseHistoryFilters(params, today);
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
        <div data-slot="history-empty" className={AFTER_HERO}>
          <EmptyCard
            title="Nenhum setor ativo."
            description="Cadastre ou reative um setor para usar a passagem de turno."
            avatarSrc={avatarUrl("vazio-lilac")}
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
        <div data-slot="history-empty" className={AFTER_HERO}>
          <EmptyCard
            title="Seu setor está inativo."
            description="Peça a um administrador para reativá-lo."
            avatarSrc={avatarUrl("vazio-lilac")}
          />
        </div>
      </Shell>
    );
  }

  const { sectorId, sectorParam } = screen;
  // Os setores vêm na ordem de `listActiveSectors` (nome, sem diferença de caixa), a mesma do Início
  // e das outras telas (PF-D1). Nenhum sort por cor aqui.
  const picker =
    sectorParam === null ? null : (
      <SectorPicker
        sectors={screen.sectors}
        selectedId={sectorParam}
        path="/passagens"
        allowAll
        query={hrefQuery(buildHistoryHref(filters))}
        layout="fit"
      />
    );

  const [shifts, items]: [HistoryShiftChoice[], HistoryItemChoice[]] =
    sectorId === null
      ? [[], []]
      : await Promise.all([
          listHistoryShifts(db, sectorId, filters.shiftId),
          listHistoryItems(db, sectorId, filters.itemId),
        ]);
  const applied: AppliedFilters = {
    ...filters,
    shiftId: shifts.some((entry) => entry.id === filters.shiftId)
      ? filters.shiftId
      : null,
    itemId: items.some((entry) => entry.id === filters.itemId)
      ? filters.itemId
      : null,
  };
  const history = await listHandoverHistory(
    db,
    actor,
    { filters: applied, sectorId, page: parsePage(params.pagina) },
    now,
  );

  const extras = sectorParam === null ? {} : { sector: sectorParam };
  const showSector = admin && sectorId === null;
  const minDate = addDays(today, -MAX_DAYS_BACK);
  const groups = groupHistoryByDay(history.rows, now);

  return (
    <HistoryScope filters={applied} extras={extras}>
      <Shell
        action={
          <div className="md:hidden">
            <HistoryFiltersMobile
              shifts={shifts}
              items={items}
              total={history.total}
              today={today}
            />
          </div>
        }
      >
        {picker && (
          <div data-slot="history-picker" className={AFTER_HERO}>
            {picker}
          </div>
        )}
        <div
          data-slot="history-filters-bar"
          className="mt-8 max-md:hidden" // seletor (ou descrição) → barra: 32
        >
          <HistoryFilters shifts={shifts} items={items} today={today} />
        </div>
        <div
          data-slot="history-summary"
          // barra (desktop) ou seletor/descrição (celular) → resumo: 24; pela linha de base
          className="mt-6 flex flex-wrap items-baseline justify-between gap-2"
        >
          <p className="font-mono text-[13px] leading-[normal] font-medium text-muted-foreground">
            Período:{" "}
            <span className="tabular-nums">
              {formatDateBR(filters.from)} a {formatDateBR(filters.to)}
            </span>
          </p>
          <span className="font-heading text-[15px] leading-[normal] font-bold">
            {pluralize(history.total, "passagem", "passagens")}
          </span>
        </div>
        <HistoryPendingArea>
          <div data-slot="history-list" className="pt-4">
            {groups.length === 0 ? (
              <EmptyCard
                title="Nenhuma passagem neste período."
                description="Mude o período ou os filtros para ver mais."
                avatarSrc={avatarUrl("vazio-lilac")}
                action={<ClearFiltersButton variant="pill" />}
              />
            ) : (
              <div className="flex flex-col gap-7">
                {groups.map((group) => (
                  <HistoryDayGroup
                    key={group.key}
                    group={group}
                    showSector={showSector}
                    sectorParam={sectorParam}
                    minDate={minDate}
                  />
                ))}
              </div>
            )}
            <Pagination
              page={history.page}
              pageCount={history.pageCount}
              pathname="/passagens"
              params={paginationParams(buildHistoryHref(applied, extras))}
              variant="numbered"
              total={history.total}
              pageSize={OPERATION_PAGE_SIZE}
            />
          </div>
        </HistoryPendingArea>
      </Shell>
    </HistoryScope>
  );
}
