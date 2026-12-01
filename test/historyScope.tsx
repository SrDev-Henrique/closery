import { type ReactNode, Suspense, useEffect, useState } from "react";

import { HistoryScope } from "@/components/passagens/HistoryScope";
import type { HistoryFilters } from "@/features/handovers/historyFilters";

/** O `HistoryScope` com o `extras` que a tela monta: o setor só quando há. */
export function ScopeFor({
  filters,
  sectorParam = null,
  children,
}: {
  filters: HistoryFilters;
  sectorParam?: string | null;
  children: ReactNode;
}) {
  return (
    <HistoryScope
      filters={filters}
      extras={sectorParam === null ? {} : { sector: sectorParam }}
    >
      {children}
    </HistoryScope>
  );
}

type Gate = {
  id: number;
  promise: Promise<void>;
  done: boolean;
  release: () => void;
};

export type NavigationHold = {
  gates: Gate[];
  announce: () => void;
  /** Chame de dentro do `router.replace` mockado: a transição que o chamou fica pendente. */
  arm: () => void;
  /** A resposta do servidor chegou: todas as navegações pendentes terminam. */
  release: () => void;
};

/**
 * Simula a navegação do Next, que mantém a transição pendente até a resposta do servidor. O
 * `replace` mockado chama `arm()`; isso monta um filho que suspende (lança a promessa, como o `use`) dentro da mesma
 * transição, então `isPending` fica verdadeiro até o `release()`. Renderize `<NavigationHolder hold={hold} />`
 * em qualquer lugar da árvore.
 */
export function createNavigationHold(): NavigationHold {
  const hold: NavigationHold = {
    gates: [],
    announce: () => {},
    arm() {
      let release: () => void = () => {};
      const promise = new Promise<void>((resolve) => {
        release = resolve;
      });
      const gate: Gate = {
        id: hold.gates.length,
        promise,
        done: false,
        release: () => {
          gate.done = true;
          release();
        },
      };
      hold.gates.push(gate);
      hold.announce();
    },
    release() {
      for (const gate of hold.gates) gate.release();
    },
  };
  return hold;
}

// Lança a promessa em vez de `use`: o `use` dentro do `act` síncrono do userEvent deixa a retomada da
// transição perdida e o `isPending` nunca volta a falso.
function Hold({ gate }: { gate: Gate }) {
  if (!gate.done) throw gate.promise;
  return null;
}

export function NavigationHolder({ hold }: { hold: NavigationHold }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    hold.announce = () => setCount((current) => current + 1);
  }, [hold]);
  return (
    <Suspense fallback={null}>
      {hold.gates.slice(0, count).map((gate) => (
        <Hold key={gate.id} gate={gate} />
      ))}
    </Suspense>
  );
}
