"use client";

import { cn } from "cn";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type MouseEvent, useState } from "react";

import { useScopedTransition } from "@/components/app-shell/TransitionScope";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

// Abaixo de 860px (o `max-md:` do projeto). Lidas só dentro de handler, nunca no render (hidratação).
const PHONE_QUERY = "(max-width: 859.98px)";
const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";

function matches(query: string): boolean {
  return (
    typeof window.matchMedia === "function" && window.matchMedia(query).matches
  );
}

/** Clique primário sem modificador: o único que a paginação assume (os outros seguem o navegador). */
function isPlainPrimaryClick(event: MouseEvent<HTMLElement>): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

/**
 * Trocar de página entra no escopo otimista (a lista fica a .6 até a resposta), o Next não rola
 * (`scroll: false`) e a janela rola ao topo: suave, ou na hora com movimento reduzido.
 */
function usePageNavigation(): (href: string) => void {
  const router = useRouter();
  const [, startTransition] = useScopedTransition();
  return (href) => {
    startTransition(() => {
      router.push(href, { scroll: false });
    });
    window.scrollTo({
      top: 0,
      behavior: matches(REDUCE_QUERY) ? "auto" : "smooth",
    });
  };
}

export function PaginationPageLink({
  href,
  page,
  current,
}: {
  href: string;
  page: number;
  current: boolean;
}) {
  const navigate = usePageNavigation();
  return (
    <Link
      href={href}
      scroll={false}
      aria-label={`Página ${page}`}
      aria-current={current ? "page" : undefined}
      onClick={(event) => {
        if (event.defaultPrevented || !isPlainPrimaryClick(event)) return;
        event.preventDefault();
        if (!current) navigate(href);
      }}
      className={cn(
        "inline-flex h-10 min-w-10 items-center justify-center rounded-full px-1.5 font-heading text-sm leading-[normal] font-bold tabular-nums outline-none transition-colors focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-ring/50",
        current
          ? "bg-primary text-primary-foreground"
          : "text-foreground hover:bg-accent",
      )}
    >
      {page}
    </Link>
  );
}

export function PaginationArrow({
  direction,
  href,
  label,
}: {
  direction: "previous" | "next";
  href: string | null;
  label: string;
}) {
  const navigate = usePageNavigation();
  // Tooltip controlado: só abre abaixo de 860 (acima disso o texto está visível). A mídia é lida aqui,
  // no handler, e não no render.
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const Icon = direction === "previous" ? ChevronLeft : ChevronRight;
  const className = cn(
    "inline-flex h-10 items-center justify-center gap-1.5 rounded-full font-heading text-sm leading-[normal] font-bold text-foreground outline-none transition-colors focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-ring/50",
    direction === "previous" ? "pr-3.5 pl-2.5" : "pr-2.5 pl-3.5",
    "max-md:size-11 max-md:px-0",
    href === null ? "cursor-default opacity-35" : "hover:bg-accent",
  );
  const content = (
    <>
      {direction === "previous" && (
        <Icon aria-hidden="true" className="size-4" />
      )}
      <span className="max-md:sr-only">{label}</span>
      {direction === "next" && <Icon aria-hidden="true" className="size-4" />}
    </>
  );

  const control =
    href === null ? (
      // Desabilitada: focável e sem `disabled`/`pointer-events-none`, para o tooltip abrir por hover e foco.
      <button
        type="button"
        aria-disabled="true"
        aria-label={label}
        onClick={(event) => event.preventDefault()}
        className={className}
      >
        {content}
      </button>
    ) : (
      <Link
        href={href}
        scroll={false}
        aria-label={label}
        onClick={(event) => {
          if (event.defaultPrevented || !isPlainPrimaryClick(event)) return;
          event.preventDefault();
          navigate(href);
        }}
        className={className}
      >
        {content}
      </Link>
    );

  return (
    <Tooltip
      open={tooltipOpen}
      onOpenChange={(open) => setTooltipOpen(open && matches(PHONE_QUERY))}
    >
      <TooltipTrigger render={control} />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
