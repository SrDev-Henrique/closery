"use client";

import { Plus } from "lucide-react";
import type { Ref } from "react";

import { Button } from "@/components/ui/button";
import type { StockItemChoice } from "@/features/requests/types";

// "Adicionar item" e a lista de escolha, no fluxo do formulário (não é popover, e abre sem animação). A lista
// mostra só o que `options` traz (os itens que ainda não entraram). O estado é de quem monta; o Esc também
// (ele fecha a lista antes de o diálogo fechar).
export function RequestItemPicker({
  buttonRef,
  listId,
  open,
  disabled,
  full,
  options,
  describedBy,
  onToggle,
  onChoose,
}: {
  buttonRef: Ref<HTMLButtonElement>;
  listId: string;
  open: boolean;
  disabled: boolean;
  // Sem item livre ou no teto de linhas: o botão fica desabilitado.
  full: boolean;
  options: readonly StockItemChoice[];
  describedBy: string | undefined;
  onToggle: () => void;
  onChoose: (itemId: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Button
        ref={buttonRef}
        type="button"
        variant="accent"
        size="pill-sm"
        className="w-fit pr-[18px] pl-3.5 text-[15px] disabled:opacity-45"
        aria-expanded={open}
        aria-controls={listId}
        aria-describedby={describedBy}
        disabled={disabled || full}
        onClick={onToggle}
      >
        <Plus aria-hidden="true" className="size-4" />
        Adicionar item
      </Button>
      <div id={listId} hidden={!open}>
        {open && (
          <ul className="flex max-h-[238px] flex-col overflow-y-auto rounded-[22px] bg-accent p-1">
            {options.map((option) => (
              <li key={option.id}>
                <button
                  type="button"
                  className="flex min-h-[46px] w-full items-center justify-between gap-3 rounded-[18px] px-3.5 py-2 text-left outline-none hover:bg-card focus-visible:inset-ring-2 focus-visible:inset-ring-foreground disabled:pointer-events-none disabled:opacity-50"
                  disabled={disabled}
                  onClick={() => onChoose(option.id)}
                >
                  <span className="min-w-0 text-[15px] font-medium break-words">
                    {option.name}
                  </span>
                  <span className="flex-none text-[13px] text-muted-foreground">
                    {option.unit}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
