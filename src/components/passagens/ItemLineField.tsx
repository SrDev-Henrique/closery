"use client";

import { Check, Plus, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ITEM_NOTE_MAX_LENGTH } from "@/features/handovers/limits";
import type { ItemLine } from "@/features/handovers/types";
import { QuantityCounter } from "./QuantityCounter";

// Uma linha de item: nome, contador e observação opcional (recolhida até a
// pessoa pedir; já abre sozinha quando existe uma).
export function ItemLineField({
  line,
  quantity,
  note,
  onQuantityChange,
  onQuantityCommit,
  onNoteChange,
  onNoteCommit,
  disabled = false,
}: {
  line: ItemLine;
  quantity: number;
  note: string;
  onQuantityChange: (value: number) => void;
  onQuantityCommit: (value: number) => void;
  onNoteChange: (value: string) => void;
  onNoteCommit: (value: string) => void;
  disabled?: boolean;
}) {
  const [noteOpen, setNoteOpen] = useState(note !== "");
  const [draft, setDraft] = useState(note);
  // A referência é o texto confirmado: o valor de `note` quando o editor abre,
  // trocado pelo texto do campo no salvar. O pai guarda o que se digita a cada
  // tecla, então `note` sozinho não distingue "confirmado" de "rascunho".
  const [reference, setReference] = useState(note);

  function save() {
    onNoteCommit(draft);
    setReference(draft);
    if (draft === "") setNoteOpen(false);
  }

  function cancel() {
    setDraft(reference);
    onNoteChange(reference);
    onNoteCommit(reference);
    if (reference === "") setNoteOpen(false);
  }

  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <span className="font-medium">{line.name}</span>
        <QuantityCounter
          label={line.name}
          unit={line.unit}
          value={quantity}
          onChange={onQuantityChange}
          onCommit={onQuantityCommit}
          disabled={disabled}
        />
      </div>
      {noteOpen ? (
        <div className="flex items-center gap-2">
          <Input
            type="text"
            autoComplete="off"
            maxLength={ITEM_NOTE_MAX_LENGTH}
            className="h-11 rounded-[16px] bg-accent dark:bg-accent dark:disabled:bg-accent px-4 text-base md:text-base leading-[normal] outline-none"
            aria-label={`Observação de ${line.name}`}
            value={draft}
            disabled={disabled}
            onChange={(event) => {
              setDraft(event.target.value);
              onNoteChange(event.target.value);
            }}
            onBlur={(event) => onNoteCommit(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                save();
              }
              if (event.key === "Escape") cancel();
            }}
          />
          <Button
            type="button"
            variant="surface"
            size="icon-pill"
            className="size-11 rounded-full bg-accent"
            aria-label={`Cancelar observação de ${line.name}`}
            disabled={disabled}
            onClick={cancel}
          >
            <X aria-hidden />
          </Button>
          <Button
            type="button"
            size="icon-pill"
            className="size-11 rounded-full"
            aria-label={`Salvar observação de ${line.name}`}
            disabled={disabled || (draft === "" && reference === "")}
            onClick={save}
          >
            <Check aria-hidden />
          </Button>
        </div>
      ) : (
        <button
          type="button"
          className="-ml-2 inline-flex h-8 items-center gap-1.5 rounded-full bg-transparent px-3 pl-2 text-[13.5px] font-medium text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring max-md:h-11"
          aria-label={`Adicionar observação em ${line.name}`}
          disabled={disabled}
          onClick={() => {
            setDraft(note);
            setReference(note);
            setNoteOpen(true);
          }}
        >
          <Plus aria-hidden className="size-[15px]" />
          Adicionar observação
        </button>
      )}
    </li>
  );
}
