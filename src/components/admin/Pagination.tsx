import Link from "next/link";

import {
  PaginationArrow,
  PaginationPageLink,
} from "@/components/admin/PaginationControls";
import { Button, buttonVariants } from "@/components/ui/button";
import { buildPageHref, pageWindow } from "@/features/admin/pagination";
import { cn } from "@/lib/utils";

export function Pagination({
  page,
  pageCount,
  pathname,
  params,
  param = "pagina",
  label = "Paginação",
  variant = "compact",
  total,
  pageSize,
  className,
}: {
  page: number;
  pageCount: number;
  pathname: string;
  params: Record<string, string | undefined>;
  param?: string;
  // Nome do <nav>: duas paginações na mesma tela (Equipe) precisam de nomes
  // diferentes para o leitor de tela distingui-las.
  label?: string;
  // A numerada é opt-in: os cinco admins e o RequestTable continuam na compacta
  // (Server Component puro). Só a numerada usa a ilha cliente `PaginationControls`.
  variant?: "compact" | "numbered";
  total?: number;
  pageSize?: number;
  // Só a numerada: o espaço acima (padrão `mt-8`; a Tabela de Solicitações usa 24).
  className?: string;
}) {
  if (pageCount <= 1) return null;

  const previous =
    page > 1 ? buildPageHref(pathname, params, param, page - 1) : null;
  const next =
    page < pageCount ? buildPageHref(pathname, params, param, page + 1) : null;
  const buttonClass = buttonVariants({ variant: "outline" });

  if (variant === "numbered") {
    const size = Math.max(1, pageSize ?? 1);
    const grandTotal = total ?? pageCount * size;
    const from = (page - 1) * size + 1;
    const to = Math.min(page * size, grandTotal);

    return (
      <nav
        aria-label={label}
        className={cn(
          "mt-8 flex flex-wrap items-center justify-between gap-4",
          className,
        )}
      >
        <span className="font-mono text-[13px] leading-[normal] font-medium text-muted-foreground">
          {`Mostrando ${from}–${to} de ${grandTotal}`}
        </span>
        <div className="flex items-center gap-1.5 rounded-full bg-card p-[5px]">
          <PaginationArrow
            direction="previous"
            href={previous}
            label="Anterior"
          />
          <span className="px-1.5 font-mono text-[13px] leading-[normal] font-medium text-foreground md:hidden">
            {page} de {pageCount}
          </span>
          <div className="flex items-center gap-0.5 max-md:hidden">
            {pageWindow(page, pageCount).map((entry, index, entries) =>
              entry === "gap" ? (
                <span
                  key={`gap-${String(entries[index - 1])}-${String(entries[index + 1])}`}
                  aria-hidden="true"
                  className="min-w-7 text-center font-bold text-muted-foreground"
                >
                  …
                </span>
              ) : (
                <PaginationPageLink
                  key={entry}
                  href={buildPageHref(pathname, params, param, entry)}
                  page={entry}
                  current={entry === page}
                />
              ),
            )}
          </div>
          <PaginationArrow direction="next" href={next} label="Próxima" />
        </div>
      </nav>
    );
  }

  return (
    <nav aria-label={label} className="flex items-center justify-between gap-2">
      {previous ? (
        <Link href={previous} className={buttonClass}>
          Anterior
        </Link>
      ) : (
        <Button type="button" variant="outline" disabled>
          Anterior
        </Button>
      )}
      <span className="text-sm text-muted-foreground tabular-nums">
        Página {page} de {pageCount}
      </span>
      {next ? (
        <Link href={next} className={buttonClass}>
          Próxima
        </Link>
      ) : (
        <Button type="button" variant="outline" disabled>
          Próxima
        </Button>
      )}
    </nav>
  );
}
