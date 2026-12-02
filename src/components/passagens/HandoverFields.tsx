"use client";

import { cn } from "cn";
import { ArrowRight, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useId } from "react";

import {
  EMPTY_CARD_ACTION_CLASS,
  EmptyCard,
} from "@/components/app-shell/EmptyCard";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { changedFrom } from "@/features/handovers/handoverChanges";
import {
  filledCount,
  sectionCountLabel,
} from "@/features/handovers/handoverProgress";
import { TEXT_MAX_LENGTH } from "@/features/handovers/limits";
import { formatQuantity } from "@/features/handovers/quantity";
import type {
  FieldChange,
  FieldValues,
  ItemLine,
} from "@/features/handovers/types";
import { avatarUrl } from "@/lib/avatarUrl";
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
  originals,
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
  originals?: FieldValues | null;
  disabled: boolean;
}) {
  const headingId = useId();
  if (lines.length === 0) return null;

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-1 rounded-[32px] bg-card px-8 pt-7 pb-3 max-md:px-5.5 max-md:pt-5.5 max-md:pb-2"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2
          id={headingId}
          className="font-heading text-[20px] leading-[normal] font-bold"
        >
          {title}
        </h2>
        <span className="font-mono text-[12px] leading-[normal] font-medium text-muted-foreground tabular-nums">
          {sectionCountLabel(filledCount(lines, values), lines.length)}
        </span>
      </div>
      <p className="mb-2 text-[14px] leading-[normal] text-muted-foreground">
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
              changedFrom={
                originals ? changedFrom(originals, values, line.itemId) : null
              }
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
        "flex flex-col gap-2.5 rounded-[32px] px-8 py-7 max-md:p-5.5",
        emphasized ? "bg-highlight text-on-pastel" : "bg-card",
      )}
    >
      <Field>
        <FieldLabel
          htmlFor={id}
          className={
            emphasized
              ? "items-center font-heading text-[26px] leading-none font-black tracking-[-0.025em] max-md:text-[22px]"
              : "font-heading text-[20px] leading-[normal] font-bold"
          }
        >
          {emphasized && (
            <TriangleAlert aria-hidden="true" className="size-5" />
          )}
          {title}
        </FieldLabel>
        <FieldDescription
          className={cn(
            "mb-1.5 text-[14px] leading-[normal] nth-last-2:mt-0",
            emphasized && "text-on-highlight-muted",
          )}
        >
          {description}
        </FieldDescription>
        <Textarea
          id={id}
          variant="surface"
          tone={emphasized ? "on-pastel" : "accent"}
          rows={4}
          maxLength={TEXT_MAX_LENGTH}
          className="min-h-30"
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          onBlur={(event) => onCommit(event.target.value)}
        />
        {value.length >= COUNTER_THRESHOLD && (
          <p
            className={cn(
              "text-xs tabular-nums",
              emphasized ? "text-on-highlight-muted" : "text-muted-foreground",
            )}
          >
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
  originals = null,
  disabled = false,
  canManageCatalog,
  itemsHref,
  beforeItems,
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
  // Os valores da passagem confirmada: só a Corrigir com motivo os passa (os selos "Era X").
  originals?: FieldValues | null;
  disabled?: boolean;
  canManageCatalog: boolean;
  itemsHref: string;
  // Seção extra antes dos itens, logo depois do cartão do setor (solicitações abertas, F4-13; README §1.3).
  beforeItems?: ReactNode;
}) {
  const noItems = controls.length === 0 && stock.length === 0;

  return (
    <FieldGroup className="gap-4">
      {beforeItems}
      {noItems ? (
        <EmptyCard
          title="Nenhum item neste setor."
          description={
            canManageCatalog
              ? "Cadastre os itens do setor para contá-los na passagem."
              : "Peça a um administrador para cadastrar os itens. Você ainda pode entregar o turno com as ocorrências."
          }
          avatarSrc={avatarUrl("vazio-itens")}
          avatarSize={64}
          action={
            canManageCatalog ? (
              <Link
                href={itemsHref}
                className={cn(EMPTY_CARD_ACTION_CLASS, "gap-2.5 px-[22px]")}
              >
                Ir para Itens
                <ArrowRight aria-hidden className="size-[18px]" />
              </Link>
            ) : undefined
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
            originals={originals}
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
            originals={originals}
            disabled={disabled}
          />
        </>
      )}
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
