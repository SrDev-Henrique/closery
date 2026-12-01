"use client";

import { Check, PencilLine, Plus, Trash2, X } from "lucide-react";
import {
  type FocusEvent,
  type KeyboardEvent,
  type SyntheticEvent,
  useEffect,
  useRef,
} from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ITEM_NOTE_MAX_LENGTH } from "@/features/handovers/limits";

// X, ✓ e excluir seguram o foco onde ele está (PD-E6): sem isso, apertar o X depois de digitar tira o
// foco do campo, o blur confirma o texto e o X chegaria tarde demais para descartar. Os dois eventos,
// porque nem todo navegador respeita o `preventDefault` do ponteiro para o foco. O `click` segue normal.
const keepFocus = (event: SyntheticEvent) => event.preventDefault();
const KEEP_FOCUS = { onPointerDown: keepFocus, onMouseDown: keepFocus };

// A observação de um item em três estados (README "Estado"): (1) "+ Adicionar observação", (2) editando
// (campo, X e ✓) e (3) salva (bloco clicável e excluir). O texto em edição é o `draft`, do pai
// (`useNoteDrafts`); quem grava é o pai, ao receber `onConfirm`.
export function ItemNoteField({
  itemName,
  note,
  draft,
  onOpen,
  onDraftChange,
  onCancel,
  onConfirm,
  onDelete,
  disabled = false,
}: {
  itemName: string;
  /** O salvo; "" = sem observação. */
  note: string;
  /** Aberto quando `!== undefined`. */
  draft: string | undefined;
  /** Abre com o texto salvo. */
  onOpen: () => void;
  onDraftChange: (text: string) => void;
  /** X e Esc. */
  onCancel: () => void;
  /** ✓, Enter e blur para fora do grupo. */
  onConfirm: () => void;
  onDelete: () => void;
  disabled?: boolean;
}) {
  const editing = draft !== undefined;
  const inputRef = useRef<HTMLInputElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  // Fechou por uma ação da pessoa (X, Esc, ✓, Enter, excluir): o foco volta ao gatilho que abriu. Quando
  // o foco já saiu do grupo (blur), ele fica onde a pessoa pôs.
  const restoreFocus = useRef(false);

  useEffect(() => {
    if (!editing) return;
    restoreFocus.current = false;
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }, [editing]);

  // Sem lista de dependências de propósito: depois de excluir, `editing` não muda e só `note` muda.
  useEffect(() => {
    if (editing || !restoreFocus.current) return;
    restoreFocus.current = false;
    openerRef.current?.focus();
  });

  function finish(action: () => void) {
    restoreFocus.current = true;
    action();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      finish(onConfirm);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      finish(onCancel);
    }
  }

  // O grupo do editor é o campo, o X e o ✓. Sair dele confirma o que há de texto; campo vazio cancela
  // (uma observação salva que foi esvaziada e largada não some: apagar é o ✓ vazio ou a lixeira).
  function handleGroupBlur(event: FocusEvent<HTMLFieldSetElement>) {
    const next = event.relatedTarget;
    if (next instanceof Node && event.currentTarget.contains(next)) return;
    if ((draft ?? "").trim() === "") onCancel();
    else onConfirm();
  }

  if (editing) {
    const canSave = draft.trim() !== "" || note !== "";
    return (
      <fieldset
        aria-label={`Editando observação de ${itemName}`}
        className="m-0 flex min-w-0 items-center gap-2 border-0 p-0"
        onBlur={handleGroupBlur}
      >
        <Input
          ref={inputRef}
          variant="surface"
          tone="accent"
          type="text"
          autoComplete="off"
          maxLength={ITEM_NOTE_MAX_LENGTH}
          placeholder="Observação"
          aria-label={`Observação de ${itemName}`}
          className="min-w-0 flex-1"
          value={draft}
          disabled={disabled}
          onChange={(event) => onDraftChange(event.target.value)}
          onKeyDown={handleKeyDown}
        />
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="surface"
                size="icon-pill"
                className="bg-accent"
                aria-label={`Cancelar observação de ${itemName}`}
                disabled={disabled}
                onClick={() => finish(onCancel)}
                {...KEEP_FOCUS}
              />
            }
          >
            <X aria-hidden strokeWidth={2.4} />
          </TooltipTrigger>
          <TooltipContent>Cancelar (Esc)</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                size="icon-pill"
                className="disabled:opacity-40"
                aria-label={`Salvar observação de ${itemName}`}
                disabled={disabled || !canSave}
                onClick={() => finish(onConfirm)}
                {...KEEP_FOCUS}
              />
            }
          >
            <Check aria-hidden strokeWidth={2.6} />
          </TooltipTrigger>
          <TooltipContent>Salvar (Enter)</TooltipContent>
        </Tooltip>
      </fieldset>
    );
  }

  if (note !== "") {
    return (
      <div className="flex items-center gap-2">
        <button
          ref={openerRef}
          type="button"
          aria-label={`Editar observação de ${itemName}`}
          disabled={disabled}
          onClick={onOpen}
          className="flex min-h-11 min-w-0 flex-1 cursor-text items-center gap-2.5 rounded-[16px] bg-accent px-4 py-2.5 text-left text-[15px] leading-[1.4] outline-none transition-[filter] hover:brightness-[1.08] focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid disabled:cursor-not-allowed disabled:opacity-60"
        >
          <PencilLine
            aria-hidden
            className="size-[15px] flex-none text-muted-foreground"
          />
          <span className="min-w-0 flex-1 break-words">{note}</span>
        </button>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="danger-soft"
                size="icon-pill"
                aria-label={`Excluir observação de ${itemName}`}
                disabled={disabled}
                onClick={() => finish(onDelete)}
                {...KEEP_FOCUS}
              />
            }
          >
            <Trash2 aria-hidden className="size-[17px]" />
          </TooltipTrigger>
          <TooltipContent>Excluir observação</TooltipContent>
        </Tooltip>
      </div>
    );
  }

  return (
    <button
      ref={openerRef}
      type="button"
      aria-label={`Adicionar observação em ${itemName}`}
      disabled={disabled}
      onClick={onOpen}
      className="-ml-2 inline-flex h-8 items-center gap-1.5 self-start rounded-full bg-transparent pr-3 pl-2 text-[13.5px] leading-[normal] font-medium text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid disabled:opacity-60 max-md:h-11"
    >
      <Plus aria-hidden className="size-3.5" strokeWidth={2.4} />
      Adicionar observação
    </button>
  );
}
