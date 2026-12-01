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
} from "react";

import { EMPTY_CARD_ACTION_CLASS } from "@/components/app-shell/EmptyCard";
import {
  TransitionScope,
  useScopedTransition,
} from "@/components/app-shell/TransitionScope";
import { PressButton } from "@/components/motion/PressButton";
import {
  buildHistoryHref,
  type HistoryFilters,
} from "@/features/handovers/historyFilters";
import { PENDING_OPACITY, pendingTransition } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

type Extras = { sector?: string };

type HistoryScopeValue = {
  /** Os filtros que a tela mostra: o otimista enquanto a URL nova não chegou. */
  filters: HistoryFilters;
  /** Aplica uma mudança: o valor aparece na hora e a URL (`replace`) vai atrás. */
  apply: (patch: Partial<HistoryFilters>) => void;
  /** Volta ao padrão (7 dias, todos os turnos, itens e situações), preservando o setor. */
  clear: () => void;
  /** Filtro, troca de setor ou de página esperando o servidor. */
  isPending: boolean;
};

const HistoryScopeContext = createContext<HistoryScopeValue | null>(null);

// `from` e `to` não entram: com período "7" o `buildHistoryHref` não os escreve.
const CLEARED: Partial<HistoryFilters> = {
  period: "7",
  shiftId: null,
  itemId: null,
  situation: "all",
};

function HistoryScopeState({
  filters,
  extras,
  children,
}: {
  filters: HistoryFilters;
  extras: Extras;
  children: ReactNode;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useScopedTransition();
  // O valor otimista dura só até a transição acabar; depois valem as props do servidor (a URL vence).
  const [optimistic, setOptimistic] = useOptimistic(
    filters,
    (_current: HistoryFilters, next: HistoryFilters) => next,
  );
  const sector = extras.sector;

  const apply = useCallback(
    (patch: Partial<HistoryFilters>) => {
      // Sobre o otimista, nunca sobre as props: dois toques seguidos somam os dois filtros.
      const next: HistoryFilters = { ...optimistic, ...patch };
      const href = buildHistoryHref(
        next,
        sector === undefined ? {} : { sector },
      );
      startTransition(() => {
        setOptimistic(next);
        router.replace(href);
      });
    },
    [optimistic, sector, router, startTransition, setOptimistic],
  );
  const clear = useCallback(() => apply(CLEARED), [apply]);

  const value = useMemo<HistoryScopeValue>(
    () => ({ filters: optimistic, apply, clear, isPending }),
    [optimistic, apply, clear, isPending],
  );
  return <HistoryScopeContext value={value}>{children}</HistoryScopeContext>;
}

/**
 * O escopo de Passagens (spec §6.3): guarda o filtro otimista e a transição que a barra, a folha, o
 * seletor de setor e a paginação compartilham. As partes de servidor (a lista, o resumo) entram como
 * `children` e continuam Server Components. Não desenha nada.
 */
export function HistoryScope({
  filters,
  extras,
  children,
}: {
  filters: HistoryFilters;
  extras: Extras;
  children: ReactNode;
}) {
  return (
    <TransitionScope>
      <HistoryScopeState filters={filters} extras={extras}>
        {children}
      </HistoryScopeState>
    </TransitionScope>
  );
}

export function useHistoryScope(): HistoryScopeValue {
  const value = useContext(HistoryScopeContext);
  if (value === null) {
    throw new Error("useHistoryScope só funciona dentro de um HistoryScope");
  }
  return value;
}

/**
 * Envolve a lista e a paginação: enquanto o servidor responde (filtro, setor ou página), a área fica
 * a .6 (`data-pending`). `initial={false}`: no HTML do servidor e na hidratação ela já está opaca, nada
 * anima na carga. Só a `opacity` é do Motion; com movimento reduzido a troca é na hora. O aviso para
 * leitor de tela mora aqui, sempre montado.
 */
export function HistoryPendingArea({ children }: { children: ReactNode }) {
  const { isPending } = useHistoryScope();
  const reduce = usePrefersReducedMotion();
  return (
    <>
      <m.div
        data-slot="history-pending-area"
        data-pending={isPending ? "" : undefined}
        initial={false}
        animate={{ opacity: isPending ? PENDING_OPACITY : 1 }}
        transition={pendingTransition(reduce)}
      >
        {children}
      </m.div>
      <span className="sr-only" aria-live="polite">
        {isPending ? "Atualizando histórico" : ""}
      </span>
    </>
  );
}

/**
 * "Limpar filtros": um botão (não um link) que usa o `clear` do escopo, ou seja, `router.replace`.
 * `text` é o da barra (44px, texto); `pill` é o do vazio (48px, primário).
 */
export function ClearFiltersButton({ variant }: { variant: "text" | "pill" }) {
  const { clear } = useHistoryScope();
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
      <X aria-hidden="true" className="size-3.5" />
      Limpar filtros
    </PressButton>
  );
}
