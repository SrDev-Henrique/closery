"use client";

import { cn } from "cn";
import { TriangleAlert } from "lucide-react";
import { type ReactNode, useId } from "react";

import { EmptyState } from "@/components/admin/EmptyState";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { TEXT_MAX_LENGTH } from "@/features/handovers/limits";
import { formatQuantity } from "@/features/handovers/quantity";
import type {
  FieldChange,
  FieldValues,
  ItemLine,
} from "@/features/handovers/types";
import { ItemLineField } from "./ItemLineField";
import type { NoteDrafts } from "./useNoteDrafts";

const COUNTER_THRESHOLD = Math.floor(TEXT_MAX_LENGTH * 0.9);

function ItemSection({
  title,
  help,
  lines,
  values,
  onChange,
  onCommit,
  noteDrafts,
  onNoteConfirm,
  onNoteDelete,
  disabled,
}: {
  title: string;
  help: string;
  lines: readonly ItemLine[];
  values: FieldValues;
  onChange: (change: FieldChange) => void;
  onCommit: (change: FieldChange) => void;
  noteDrafts: NoteDrafts;
  onNoteConfirm: (itemId: string) => void;
  onNoteDelete: (itemId: string) => void;
  disabled: boolean;
}) {
  const headingId = useId();
  if (lines.length === 0) return null;

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-2.5 rounded-[32px] bg-card p-8 max-md:p-5.5"
    >
      <h2
        id={headingId}
        className="font-heading text-[20px] leading-none font-bold"
      >
        {title}
      </h2>
      <p className="text-[14px] leading-[normal] text-muted-foreground">
        {help}
      </p>
      <ul className="flex flex-col">
        {lines.map((line) => {
          const note = values.notes[line.itemId] ?? "";
          return (
            <ItemLineField
              key={line.itemId}
              line={line}
              quantity={values.quantities[line.itemId] ?? 0}
              note={note}
              noteDraft={noteDrafts.drafts[line.itemId]}
              disabled={disabled}
              onQuantityChange={(value) =>
                onChange({ field: "quantity", itemId: line.itemId, value })
              }
              onQuantityCommit={(value) =>
                onCommit({ field: "quantity", itemId: line.itemId, value })
              }
              onNoteOpen={() => noteDrafts.open(line.itemId, note)}
              onNoteDraftChange={(text) => noteDrafts.change(line.itemId, text)}
              onNoteCancel={() => noteDrafts.cancel(line.itemId)}
              onNoteConfirm={() => onNoteConfirm(line.itemId)}
              onNoteDelete={() => onNoteDelete(line.itemId)}
            />
          );
        })}
      </ul>
    </section>
  );
}

function TextSection({
  title,
  description,
  value,
  onChange,
  onCommit,
  disabled,
  emphasized = false,
}: {
  title: string;
  description: string;
  value: string;
  onChange: (value: string) => void;
  onCommit: (value: string) => void;
  disabled: boolean;
  emphasized?: boolean;
}) {
  const id = useId();
  return (
    <section
      className={cn(
        "flex flex-col gap-2.5 rounded-[32px] p-8 max-md:p-5.5",
        emphasized ? "bg-highlight text-on-pastel" : "bg-card",
      )}
    >
      <Field>
        <FieldLabel
          htmlFor={id}
          className={
            emphasized
              ? "font-heading text-[26px] leading-none font-black tracking-[-0.025em] max-md:text-[22px]"
              : "font-heading text-[20px] leading-none font-bold"
          }
        >
          {emphasized && (
            <TriangleAlert aria-hidden="true" className="size-4" />
          )}
          {title}
        </FieldLabel>
        <FieldDescription
          className={cn(
            "text-[14px] leading-[normal]",
            emphasized && "text-on-highlight-muted",
          )}
        >
          {description}
        </FieldDescription>
        <Textarea
          id={id}
          rows={4}
          maxLength={TEXT_MAX_LENGTH}
          className={cn(
            "text-base md:text-base",
            emphasized &&
              "border-0 bg-on-pastel-soft focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-on-pastel dark:bg-on-pastel-soft dark:disabled:bg-on-pastel-soft",
          )}
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          onBlur={(event) => onCommit(event.target.value)}
        />
        {value.length >= COUNTER_THRESHOLD && (
          <p className="text-xs text-muted-foreground tabular-nums">
            {formatQuantity(value.length)} de {formatQuantity(TEXT_MAX_LENGTH)}{" "}
            caracteres
          </p>
        )}
      </Field>
    </section>
  );
}

// Corpo do formulário da passagem, sem estado próprio: valores e eventos vêm
// do pai (que decide salvar sozinho ou só ao registrar a correção).
export function HandoverFields({
  controls,
  stock,
  values,
  onChange,
  onCommit,
  noteDrafts,
  onNoteConfirm,
  onNoteDelete,
  disabled = false,
  canManageCatalog,
  itemsHref,
  afterItems,
}: {
  controls: readonly ItemLine[];
  stock: readonly ItemLine[];
  values: FieldValues;
  onChange: (change: FieldChange) => void;
  onCommit: (change: FieldChange) => void;
  // As observações abertas (texto local, PD-E6) e o que fazer ao confirmar ou excluir uma. O pai grava.
  noteDrafts: NoteDrafts;
  onNoteConfirm: (itemId: string) => void;
  onNoteDelete: (itemId: string) => void;
  disabled?: boolean;
  canManageCatalog: boolean;
  itemsHref: string;
  // Seção extra entre os itens e as ocorrências (solicitações abertas, F4-13).
  afterItems?: ReactNode;
}) {
  const noItems = controls.length === 0 && stock.length === 0;

  return (
    <FieldGroup className="gap-8">
      {noItems ? (
        <EmptyState
          title="Nenhum item neste setor."
          description={
            canManageCatalog
              ? "Cadastre os itens do setor para contá-los na passagem."
              : "Peça a um administrador para cadastrar os itens. Você ainda pode entregar o turno com as ocorrências."
          }
          action={
            canManageCatalog
              ? { label: "Ir para Itens", href: itemsHref }
              : undefined
          }
        />
      ) : (
        <>
          <ItemSection
            title="Controles"
            help="Soma no período, como redes danificadas."
            lines={controls}
            values={values}
            onChange={onChange}
            onCommit={onCommit}
            noteDrafts={noteDrafts}
            onNoteConfirm={onNoteConfirm}
            onNoteDelete={onNoteDelete}
            disabled={disabled}
          />
          <ItemSection
            title="Estoque"
            help="Contagem de agora. Vale a última, nunca a soma."
            lines={stock}
            values={values}
            onChange={onChange}
            onCommit={onCommit}
            noteDrafts={noteDrafts}
            onNoteConfirm={onNoteConfirm}
            onNoteDelete={onNoteDelete}
            disabled={disabled}
          />
        </>
      )}
      {afterItems}
      <TextSection
        title="Ocorrências do turno"
        description="Opcional. Conte o que saiu do normal."
        value={values.occurrencesText}
        disabled={disabled}
        onChange={(value) => onChange({ field: "occurrences", value })}
        onCommit={(value) => onCommit({ field: "occurrences", value })}
      />
      <TextSection
        title="Fica para o próximo turno"
        description="Opcional. O que quem recebe precisa saber primeiro."
        value={values.nextShiftText}
        disabled={disabled}
        emphasized
        onChange={(value) => onChange({ field: "nextShift", value })}
        onCommit={(value) => onCommit({ field: "nextShift", value })}
      />
    </FieldGroup>
  );
}
