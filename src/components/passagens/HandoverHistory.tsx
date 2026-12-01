import Link from "next/link";

import { Pagination } from "@/components/admin/Pagination";
import {
  EMPTY_CARD_ACTION_CLASS,
  EmptyCard,
} from "@/components/app-shell/EmptyCard";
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

function Header() {
  return (
    <header className="flex items-start justify-between gap-3 pb-1">
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-[44px] leading-[0.95] font-black tracking-[-0.04em] @min-[900px]/main:text-[60px] @min-[1040px]/main:text-[72px]">
          {TITLE}
        </h1>
        <p className="text-[17px] leading-[1.5] text-muted-foreground">
          {DESCRIPTION}
        </p>
      </div>
    </header>
  );
}

export async function HandoverHistory({ searchParams }: HandoverHistoryProps) {
  const actor = await requireUser();
  const params = await searchParams;
  const now = new Date();
  const filters = parseHistoryFilters(params, todayInSaoPaulo(now));
  const admin = isAdmin(actor);

  // Admin escolhe o setor (ou "Todos os setores", sem cookie); operador usa o
  // próprio setor e nunca vê o seletor.
  const screen = await resolveScreenSector(db, actor, {
    url: params.setor,
    allowAll: true,
  });
  if (screen.kind === "none") {
    return (
      <div className="flex flex-col gap-6">
        <Header />
        <EmptyCard
          avatarSrc={avatarUrl("vazio-lilac")}
          title="Nenhum setor ativo."
          description="Cadastre ou reative um setor para usar a passagem de turno."
          action={
            <Link href="/admin/setores" className={EMPTY_CARD_ACTION_CLASS}>
              Ir para Setores
            </Link>
          }
        />
      </div>
    );
  }
  if (screen.kind === "missing" || screen.kind === "inactive") {
    return (
      <div className="flex flex-col gap-6">
        <Header />
        <EmptyCard
          avatarSrc={avatarUrl("vazio-lilac")}
          title="Seu setor está inativo."
          description="Peça a um administrador para reativá-lo."
        />
      </div>
    );
  }

  const { sectorId, sectorParam } = screen;
  // O protótipo mostra os setores na ordem da paleta (criação), não alfabética.
  // A cor é a chave estável que reproduce essa ordem sem depender do nome.
  const COLOR_ORDER = ["lilac", "peach", "sky", "green", "pink"] as const;
  const orderedSectors = [...screen.sectors].sort(
    (a, b) =>
      COLOR_ORDER.indexOf(a.color as (typeof COLOR_ORDER)[number]) -
      COLOR_ORDER.indexOf(b.color as (typeof COLOR_ORDER)[number]),
  );
  const picker =
    sectorParam === null ? null : (
      <SectorPicker
        sectors={orderedSectors}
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
  const today = todayInSaoPaulo(now);
  const minDate = addDays(today, -MAX_DAYS_BACK);
  const groups = groupHistoryByDay(history.rows, now);

  return (
    <HistoryScope filters={applied} extras={extras}>
      <div className="flex flex-col gap-7 pt-7 max-md:gap-6 max-md:pt-3">
        <div className="flex items-start justify-between gap-3">
          <Header />
          <div className="md:hidden">
            <HistoryFiltersMobile
              shifts={shifts}
              items={items}
              total={history.total}
              today={today}
            />
          </div>
        </div>
        {picker}
        <HistoryFilters shifts={shifts} items={items} today={today} />
        <div className="flex flex-col gap-5 max-md:gap-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[13px] text-muted-foreground">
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
            <div className="flex flex-col gap-5 max-md:gap-6">
              {groups.length === 0 ? (
                <EmptyCard
                  avatarSrc={avatarUrl("vazio-lilac")}
                  title="Nenhuma passagem neste período."
                  description="Mude o período ou os filtros para ver mais."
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
        </div>
      </div>
    </HistoryScope>
  );
}
