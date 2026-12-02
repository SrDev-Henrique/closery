"use client";

import { X } from "lucide-react";
import * as m from "motion/react-m";
import { useRouter } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useOptimistic,
  useState,
} from "react";

import { EMPTY_CARD_ACTION_CLASS } from "@/components/app-shell/EmptyCard";
import {
  TransitionScope,
  useScopedTransition,
} from "@/components/app-shell/TransitionScope";
import { PressButton } from "@/components/motion/PressButton";
import {
  buildRequestsHref,
  defaultRequestFilters,
  type RequestFilters,
  type RequestView,
  resetPaging,
  viewHrefs,
} from "@/features/requests/requestFilters";
import { PENDING_OPACITY, pendingTransition } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

type Extras = { sector?: string };

export type RequestsScopeValue = {
  /** Os filtros que a tela mostra: o otimista enquanto a URL nova não chegou. */
  filters: RequestFilters;
  /** Aplica uma mudança: o valor aparece na hora e a URL (`replace`) vai atrás, de volta à primeira página. */
  apply: (patch: Partial<RequestFilters>) => void;
  /** Volta ao padrão, preservando a visão e o setor. */
  clear: () => void;
  /** Troca a visão: aparece na hora e navega com `push` (é uma página nova, como o link do seletor). */
  showView: (view: RequestView) => void;
  /** Filtro, busca, visão, setor ou "Carregar mais" esperando o servidor. */
  isPending: boolean;
  /** O sheet de filtros: um só, aberto pelo botão do celular ou pela pílula do desktop. */
  sheetOpen: boolean;
  setSheetOpen: (open: boolean) => void;
};

const RequestsScopeContext = createContext<RequestsScopeValue | null>(null);

function RequestsScopeState({
  filters,
  extras,
  children,
}: {
  filters: RequestFilters;
  extras: Extras;
  children: ReactNode;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useScopedTransition();
  // O valor otimista dura só até a transição acabar; depois valem as props do servidor (a URL vence).
  const [optimistic, setOptimistic] = useOptimistic(
    filters,
    (_current: RequestFilters, next: RequestFilters) => next,
  );
  // O sheet não é navegação: aplicar um filtro com ele aberto não o fecha.
  const [sheetOpen, setSheetOpen] = useState(false);
  const sector = extras.sector;

  const replaceWith = useCallback(
    (next: RequestFilters) => {
      const href = buildRequestsHref(
        next,
        sector === undefined ? {} : { sector },
      );
      startTransition(() => {
        setOptimistic(next);
        // Filtro e busca não rolam a página (README §2) e não enchem o histórico (T5).
        router.replace(href, { scroll: false });
      });
    },
    [sector, router, startTransition, setOptimistic],
  );

  const apply = useCallback(
    (patch: Partial<RequestFilters>) => {
      // Sobre o otimista, nunca sobre as props: dois toques seguidos somam os dois filtros.
      replaceWith(resetPaging({ ...optimistic, ...patch }));
    },
    [optimistic, replaceWith],
  );

  const clear = useCallback(() => {
    replaceWith({ ...defaultRequestFilters(), view: optimistic.view });
  }, [optimistic.view, replaceWith]);

  const showView = useCallback(
    (view: RequestView) => {
      const next = resetPaging({ ...optimistic, view });
      // Os mesmos hrefs do seletor de visão (links): mantêm os filtros e zeram a paginação.
      const href = viewHrefs(
        optimistic,
        sector === undefined ? {} : { sector },
      )[view];
      startTransition(() => {
        setOptimistic(next);
        router.push(href);
      });
    },
    [optimistic, sector, router, startTransition, setOptimistic],
  );

  const value = useMemo<RequestsScopeValue>(
    () => ({
      filters: optimistic,
      apply,
      clear,
      showView,
      isPending,
      sheetOpen,
      setSheetOpen,
    }),
    [optimistic, apply, clear, showView, isPending, sheetOpen],
  );
  return <RequestsScopeContext value={value}>{children}</RequestsScopeContext>;
}

/**
 * O escopo de Solicitações (spec §6, SE-E2), no molde do `HistoryScope` de Passagens: guarda o filtro
 * otimista e a transição que a busca, o sheet, as pílulas, o seletor de setor, o seletor de visão e o
 * "Carregar mais" compartilham. As partes de servidor (o quadro, a lista, a tabela) entram como
 * `children` e continuam Server Components. Não desenha nada.
 */
export function RequestsScope({
  filters,
  extras,
  children,
}: {
  filters: RequestFilters;
  extras: Extras;
  children: ReactNode;
}) {
  return (
    <TransitionScope>
      <RequestsScopeState filters={filters} extras={extras}>
        {children}
      </RequestsScopeState>
    </TransitionScope>
  );
}

export function useRequestsScope(): RequestsScopeValue {
  const value = useContext(RequestsScopeContext);
  if (value === null) {
    throw new Error("useRequestsScope só funciona dentro de um RequestsScope");
  }
  return value;
}

/**
 * Envolve as visões (Quadro, Lista, Tabela e o vazio): enquanto o servidor responde (filtro, busca,
 * setor, visão ou "Carregar mais"), a área fica a .6 (`data-pending`). `initial={false}`: no HTML do
 * servidor e na hidratação ela já está opaca, nada anima na carga. Só a `opacity` é do Motion; com
 * movimento reduzido a troca é na hora. O aviso para leitor de tela mora aqui, sempre montado.
 */
export function RequestsPendingArea({ children }: { children: ReactNode }) {
  const { isPending } = useRequestsScope();
  const reduce = usePrefersReducedMotion();
  return (
    <>
      <m.div
        data-slot="requests-pending-area"
        data-pending={isPending ? "" : undefined}
        initial={false}
        animate={{ opacity: isPending ? PENDING_OPACITY : 1 }}
        transition={pendingTransition(reduce)}
      >
        {children}
      </m.div>
      <span className="sr-only" aria-live="polite">
        {isPending ? "Atualizando solicitações" : ""}
      </span>
    </>
  );
}

/**
 * "Limpar filtros": um botão (não um link) que usa o `clear` do escopo, ou seja, `router.replace`.
 * `text` é o da barra (44px, texto); `pill` é o do vazio (48px, primário).
 */
export function ClearRequestFiltersButton({
  variant,
}: {
  variant: "text" | "pill";
}) {
  const { clear } = useRequestsScope();
  if (variant === "pill") {
    return (
      <PressButton
        type="button"
        onClick={clear}
        className={EMPTY_CARD_ACTION_CLASS}
      >
        Limpar filtros
      </PressButton>
    );
  }
  return (
    <PressButton
      type="button"
      onClick={clear}
      className="inline-flex h-11 items-center gap-1.5 rounded-full px-3.5 font-heading text-sm leading-[normal] font-bold text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring"
    >
      <X aria-hidden="true" strokeWidth={2.4} className="size-3.5" />
      Limpar filtros
    </PressButton>
  );
}
