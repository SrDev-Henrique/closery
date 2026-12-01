"use client";

import { useCallback, useMemo, useRef, useState } from "react";

// O texto da observação enquanto a pessoa edita (PD-E6). Mora aqui, fora dos valores do formulário:
// digitar não mexe no formulário nem no autosave; o texto só vai quando alguém confirma.
export type NoteDrafts = {
  /** itemId → texto em edição (só os abertos). */
  drafts: Readonly<Record<string, string>>;
  isOpen(itemId: string): boolean;
  open(itemId: string, initial: string): void;
  change(itemId: string, text: string): void;
  /** X e Esc: fecha e descarta. */
  cancel(itemId: string): void;
  /** Fecha e devolve o texto com `trim`; `undefined` se o item não estava aberto. */
  confirm(itemId: string): string | undefined;
  /** Fecha todos e devolve os textos com `trim` (entregar, ver o resumo, trocar turno ou data). */
  confirmAll(): { itemId: string; value: string }[];
  hasOpen: boolean;
};

type Drafts = Readonly<Record<string, string>>;

function without(drafts: Drafts, itemId: string): Drafts {
  const { [itemId]: _closed, ...rest } = drafts;
  return rest;
}

export function useNoteDrafts(): NoteDrafts {
  // A fonte de verdade é a ref: `confirm` e `confirmAll` rodam no mesmo evento do último `change`,
  // antes de o state renderizar. O state só existe para a tela acompanhar.
  const latest = useRef<Drafts>({});
  const [drafts, setDrafts] = useState<Drafts>({});

  const write = useCallback((next: Drafts) => {
    latest.current = next;
    setDrafts(next);
  }, []);

  const open = useCallback(
    (itemId: string, initial: string) => {
      write({ ...latest.current, [itemId]: initial });
    },
    [write],
  );

  const change = useCallback(
    (itemId: string, text: string) => {
      if (latest.current[itemId] === undefined) return;
      write({ ...latest.current, [itemId]: text });
    },
    [write],
  );

  const cancel = useCallback(
    (itemId: string) => {
      if (latest.current[itemId] === undefined) return;
      write(without(latest.current, itemId));
    },
    [write],
  );

  const confirm = useCallback(
    (itemId: string): string | undefined => {
      const text = latest.current[itemId];
      if (text === undefined) return undefined;
      write(without(latest.current, itemId));
      return text.trim();
    },
    [write],
  );

  const confirmAll = useCallback(() => {
    const entries = Object.entries(latest.current).map(([itemId, text]) => ({
      itemId,
      value: text.trim(),
    }));
    if (entries.length > 0) write({});
    return entries;
  }, [write]);

  const isOpen = useCallback(
    (itemId: string) => drafts[itemId] !== undefined,
    [drafts],
  );

  return useMemo(
    () => ({
      drafts,
      isOpen,
      open,
      change,
      cancel,
      confirm,
      confirmAll,
      hasOpen: Object.keys(drafts).length > 0,
    }),
    [drafts, isOpen, open, change, cancel, confirm, confirmAll],
  );
}
