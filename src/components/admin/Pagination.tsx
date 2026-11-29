import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { buildPageHref } from "@/features/admin/pagination";
import { pageWindow } from "@/features/handovers/historyPresentation";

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
}: {
  page: number;
  pageCount: number;
  pathname: string;
  params: Record<string, string | undefined>;
  param?: string;
  // Nome do <nav>: duas paginações na mesma tela (Equipe) precisam de nomes
  // diferentes para o leitor de tela distingui-las.
  label?: string;
  // A numerada é opt-in: os cinco admins e o RequestTable continuam na compacta.
  variant?: "compact" | "numbered";
  total?: number;
  pageSize?: number;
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
    const arrowClass =
      "inline-flex h-10 max-md:h-11 items-center justify-center gap-1.5 rounded-full px-2.5 text-sm font-bold text-foreground transition-colors hover:bg-accent focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-ring/50 outline-none max-md:px-3";

    return (
      <nav
        aria-label={label}
        className="mt-8 flex flex-wrap items-center justify-between gap-4"
      >
        <span className="font-mono text-[13px] font-medium text-muted-foreground max-md:hidden">
          {`Mostrando ${from}–${to} de ${grandTotal}`}
        </span>
        <div className="flex items-center gap-1.5 rounded-full bg-card p-1.5">
          {previous ? (
            <Link href={previous} aria-label="Anterior" className={arrowClass}>
              <ChevronLeft aria-hidden="true" className="size-4" />
              <span className="max-md:sr-only">Anterior</span>
            </Link>
          ) : (
            <Button
              type="button"
              variant="ghost"
              disabled
              aria-label="Anterior"
              className={arrowClass}
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
              <span className="max-md:sr-only">Anterior</span>
            </Button>
          )}

          <span className="font-mono text-[13px] text-muted-foreground md:hidden">
            {page} de {pageCount}
          </span>
          {pageWindow(page, pageCount).map((entry, index, entries) =>
            entry === "gap" ? (
              <span
                key={`gap-${String(entries[index - 1])}-${String(entries[index + 1])}`}
                aria-hidden="true"
                className="flex h-7 w-7 items-center justify-center text-muted-foreground max-md:hidden"
              >
                …
              </span>
            ) : (
              <Link
                key={entry}
                href={buildPageHref(pathname, params, param, entry)}
                aria-label={`Página ${entry}`}
                aria-current={entry === page ? "page" : undefined}
                className={`inline-flex size-10 items-center justify-center rounded-full font-mono text-[13px] font-bold tabular-nums outline-none transition-colors focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-ring/50 max-md:hidden ${
                  entry === page
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground hover:bg-accent"
                }`}
              >
                {entry}
              </Link>
            ),
          )}

          {next ? (
            <Link href={next} aria-label="Próxima" className={arrowClass}>
              <span className="max-md:sr-only">Próxima</span>
              <ChevronRight aria-hidden="true" className="size-4" />
            </Link>
          ) : (
            <Button
              type="button"
              variant="ghost"
              disabled
              aria-label="Próxima"
              className={arrowClass}
            >
              <span className="max-md:sr-only">Próxima</span>
              <ChevronRight aria-hidden="true" className="size-4" />
            </Button>
          )}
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
