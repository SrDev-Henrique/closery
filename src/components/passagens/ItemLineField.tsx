import { PencilLine } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { ItemLine } from "@/features/handovers/types";
import { ItemNoteField } from "./ItemNoteField";
import { QuantityCounter } from "./QuantityCounter";

// Uma linha de item: nome, contador e a observação em três estados (`ItemNoteField`). O texto em edição
// é o `noteDraft` do pai; quem grava a observação é o pai, em `onNoteConfirm` (PD-E6).
export function ItemLineField({
  line,
  quantity,
  note,
  noteDraft,
  onQuantityChange,
  onQuantityCommit,
  onNoteOpen,
  onNoteDraftChange,
  onNoteCancel,
  onNoteConfirm,
  onNoteDelete,
  changedFrom = null,
  disabled = false,
}: {
  line: ItemLine;
  quantity: number;
  /** A observação salva; "" = sem. */
  note: string;
  /** O texto em edição; `undefined` = o editor está fechado. */
  noteDraft: string | undefined;
  onQuantityChange: (value: number) => void;
  onQuantityCommit: (value: number) => void;
  onNoteOpen: () => void;
  onNoteDraftChange: (text: string) => void;
  onNoteCancel: () => void;
  onNoteConfirm: () => void;
  onNoteDelete: () => void;
  /** O valor antes da correção ("20", "outra obs."), para o selo "Era X". Lido a partir da Task 18. */
  changedFrom?: string | null;
  disabled?: boolean;
}) {
  return (
    <li className="flex flex-col gap-2.5 border-t py-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="flex min-w-0 flex-[1_1_200px] flex-wrap items-center gap-2.5">
          <span className="font-heading text-[16px] leading-[1.3] font-bold break-words">
            {line.name}
          </span>
          {changedFrom ? (
            <Badge variant="info" size="sm">
              <PencilLine aria-hidden="true" />
              {`Era ${changedFrom}`}
            </Badge>
          ) : null}
        </div>
        <QuantityCounter
          label={line.name}
          unit={line.unit}
          value={quantity}
          onChange={onQuantityChange}
          onCommit={onQuantityCommit}
          disabled={disabled}
        />
      </div>
      <ItemNoteField
        itemName={line.name}
        note={note}
        draft={noteDraft}
        onOpen={onNoteOpen}
        onDraftChange={onNoteDraftChange}
        onCancel={onNoteCancel}
        onConfirm={onNoteConfirm}
        onDelete={onNoteDelete}
        disabled={disabled}
      />
    </li>
  );
}
