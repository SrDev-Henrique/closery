import Link from "next/link";

import { Pagination } from "@/components/admin/Pagination";
import { UserAvatar } from "@/components/app-shell/UserAvatar";
import { OPERATION_PAGE_SIZE, type Page } from "@/features/admin/pagination";
import { avatarTilt } from "@/features/handovers/historyPresentation";
import { formatDateBR, saoPauloParts } from "@/features/handovers/saoPaulo";
import { destinationLabel } from "@/features/requests/text";
import type { RequestListItem } from "@/features/requests/types";
import { REQUESTS_PATH, requestHref } from "@/features/requests/urls";
import { SECTOR_COLOR_BG } from "@/features/sectors/colors";
import { avatarUrl } from "@/lib/avatarUrl";
import { cn } from "@/lib/utils";

import { RequestStatusBadge } from "./RequestStatusBadge";
import { StaleBadge } from "./StaleBadge";

// As colunas do protótipo, escritas por extenso (o Tailwind só gera o que encontra como texto no código).
// Com Setor: Descrição, Setor, Destino, Itens, Quem criou, Criada em, Status, Dias no status.
const COLUMNS_WITH_SECTOR =
  "grid-cols-[minmax(220px,2.4fr)_100px_minmax(150px,1.3fr)_48px_128px_100px_minmax(190px,1.5fr)_92px]";
const COLUMNS_PLAIN =
  "grid-cols-[minmax(240px,2.6fr)_minmax(160px,1.3fr)_48px_128px_100px_minmax(190px,1.5fr)_92px]";

const HEAD_CLASS =
  "font-mono text-[11px] leading-[normal] font-medium tracking-[0.06em] text-muted-foreground uppercase";

function Head({ children, right }: { children: string; right?: boolean }) {
  return (
    <span role="columnheader" className={cn(HEAD_CLASS, right && "text-right")}>
      {children}
    </span>
  );
}

// Tabela: lista plana paginada (a Tabela é o arquivo, sem a janela de 30 dias), 20 por página e numerada.
// É uma grade de <div> com os papéis de tabela (SE-E15): `border-radius` não funciona em <tr>, e o raio 18 da
// linha e o 28 do contêiner são do desenho. O elemento `role="table"` rola na horizontal sozinho: a página nunca rola.
// A linha inteira abre o preview pelo link esticado da descrição (`after:absolute`, a linha é `relative`), que é
// também o alvo de toque (44px no celular). Sem JavaScript: Server Component; só a paginação traz uma ilha.
export function RequestTable({
  page,
  showSector,
  pageParams,
}: {
  page: Page<RequestListItem>;
  showSector: boolean;
  pageParams: Record<string, string>;
}) {
  const columns = showSector ? COLUMNS_WITH_SECTOR : COLUMNS_PLAIN;
  return (
    <div>
      <div className="overflow-hidden rounded-[28px] bg-card">
        <div
          role="table"
          aria-label="Solicitações"
          data-slot="request-table"
          className="overflow-x-auto overflow-y-hidden overscroll-x-contain"
        >
          <div
            className={cn(
              "py-1.5",
              showSector ? "min-w-[1080px]" : "min-w-[980px]",
            )}
          >
            <div role="rowgroup">
              <div
                role="row"
                className={cn("grid items-center gap-x-4 px-5 py-3", columns)}
              >
                <Head>Descrição</Head>
                {showSector && <Head>Setor</Head>}
                <Head>Destino</Head>
                <Head right>Itens</Head>
                <Head>Quem criou</Head>
                <Head right>Criada em</Head>
                <Head>Status</Head>
                <Head right>Dias no status</Head>
              </div>
            </div>
            <div role="rowgroup">
              {page.rows.map((row, index) => (
                <div
                  key={row.id}
                  role="row"
                  className={cn(
                    "relative mx-1.5 grid min-h-21 items-center gap-x-4 rounded-[18px] px-3.5 py-2.5 text-sm leading-[normal] transition-colors hover:bg-accent motion-reduce:transition-none",
                    columns,
                    index > 0 && "shadow-[inset_0_1px_0_var(--border)]",
                  )}
                >
                  <div role="cell" className="min-w-0">
                    <Link
                      href={requestHref(row.id)}
                      scroll={false}
                      draggable={false}
                      className="inline-flex min-h-9 max-w-full items-center font-heading text-[15px] leading-[1.3] font-bold outline-none after:absolute after:inset-0 after:rounded-[18px] focus-visible:after:ring-3 focus-visible:after:ring-ring/50 max-md:min-h-11"
                    >
                      <span className="line-clamp-2 break-words">
                        {row.description}
                      </span>
                    </Link>
                  </div>
                  {showSector && (
                    <div
                      role="cell"
                      className="flex min-w-0 items-center gap-[7px]"
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "size-[7px] flex-none rounded-full",
                          SECTOR_COLOR_BG[row.sectorColor],
                        )}
                      />
                      <span className="min-w-0 truncate">{row.sectorName}</span>
                    </div>
                  )}
                  <div
                    role="cell"
                    className="min-w-0 leading-[1.35] break-words"
                  >
                    {destinationLabel(
                      row.destinationName,
                      row.destinationIsOther,
                    )}
                  </div>
                  <div
                    role="cell"
                    className="text-right font-semibold tabular-nums"
                  >
                    {row.itemCount}
                  </div>
                  <div role="cell" className="flex min-w-0 items-center gap-2">
                    <UserAvatar
                      src={avatarUrl(row.createdById)}
                      size={26}
                      tilt={Number.parseFloat(avatarTilt(row.id))}
                    />
                    <span className="min-w-0 truncate">
                      {row.createdByName}
                    </span>
                  </div>
                  <div
                    role="cell"
                    className="text-right font-mono text-[13px] leading-[normal] font-medium tabular-nums"
                  >
                    {formatDateBR(saoPauloParts(row.createdAt).date)}
                  </div>
                  <div role="cell" className="flex flex-wrap gap-1">
                    <RequestStatusBadge
                      status={row.status}
                      size="lg"
                      className="px-2"
                    />
                    {row.stale && (
                      <StaleBadge
                        days={row.daysInStatus}
                        size="lg"
                        className="px-2"
                      />
                    )}
                  </div>
                  <div
                    role="cell"
                    className="text-right font-mono text-[13px] leading-[normal] font-medium tabular-nums"
                  >
                    {row.daysInStatus}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <Pagination
        page={page.page}
        pageCount={page.pageCount}
        pathname={REQUESTS_PATH}
        params={pageParams}
        variant="numbered"
        total={page.total}
        pageSize={OPERATION_PAGE_SIZE}
        className="mt-6"
      />
    </div>
  );
}
