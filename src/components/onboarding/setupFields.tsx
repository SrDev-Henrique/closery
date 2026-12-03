"use client";

import { type LucideIcon, Package, Sigma } from "lucide-react";
import { type Ref, useId } from "react";

import {
  DIALOG_FIELD_CLASS,
  DIALOG_HINT_CLASS,
  DIALOG_INPUT_CLASS,
  DIALOG_LABEL_CLASS,
  DialogFieldError,
} from "@/components/admin/dialogField";
import { SelectField } from "@/components/admin/SelectField";
import {
  Field,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Segmented, type SegmentedOption } from "@/components/ui/segmented";
import {
  ITEM_KIND_HELP,
  ITEM_KIND_LABELS,
  ITEM_UNIT_LABELS,
  ITEM_UNITS,
  OTHER_UNIT,
  type UnitChoice,
} from "@/features/admin/itemOptions";
import { ITEM_KINDS, type ItemKind } from "@/lib/itemKinds";
import { cn } from "@/lib/utils";

// Os campos das telas de Configuração, nas duas formas: o formulário de adicionar (em grade, com os erros
// numa linha embaixo) e o modal de editar (empilhados, cada erro no campo). Mesmo visual dos modais dos
// cadastros (campo de 52px, anel de 2px de erro, rótulo Geist 14/600).

/** O campo de texto de 52px. Com `showError={false}` o erro é desenhado por quem monta a grade. */
export function LabeledInput({
  label,
  value,
  onChange,
  error,
  errorId,
  showError = true,
  placeholder,
  inputRef,
  type = "text",
  mono = false,
  className,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  /** O `id` do erro, quando quem monta a grade o desenha fora (`aria-describedby`). */
  errorId?: string;
  showError?: boolean;
  placeholder?: string;
  inputRef?: Ref<HTMLInputElement>;
  type?: "text" | "time";
  mono?: boolean;
  className?: string;
  maxLength?: number;
}) {
  const uid = useId();
  const ownErrorId = errorId ?? `${uid}-error`;
  return (
    <Field
      data-invalid={error ? true : undefined}
      className={cn(DIALOG_FIELD_CLASS, className)}
    >
      <FieldLabel htmlFor={`${uid}-input`} className={DIALOG_LABEL_CLASS}>
        {label}
      </FieldLabel>
      <Input
        ref={inputRef}
        id={`${uid}-input`}
        type={type}
        step={type === "time" ? 60 : undefined}
        autoComplete="off"
        variant="surface"
        className={cn(DIALOG_INPUT_CLASS, mono && "font-mono tabular-nums")}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? ownErrorId : undefined}
      />
      {showError && error && (
        <DialogFieldError id={ownErrorId}>{error}</DialogFieldError>
      )}
    </Field>
  );
}

const KIND_ICONS: Record<ItemKind, LucideIcon> = {
  control: Sigma,
  stock: Package,
};

const KIND_OPTIONS: SegmentedOption[] = ITEM_KINDS.map((kind) => ({
  id: kind,
  name: ITEM_KIND_LABELS[kind],
  label: ITEM_KIND_LABELS[kind],
  icon: KIND_ICONS[kind],
}));

function isItemKind(value: string): value is ItemKind {
  return ITEM_KINDS.some((kind) => kind === value);
}

/**
 * O tipo do item (Controle ou Estoque): um segmentado que nunca fica vazio, com a ajuda do tipo marcado.
 *
 * `min-w-[15rem]` (240px): na grade de quatro colunas do formulário de adicionar o segmentado cai na largura
 * mínima e cada opção divide ela ao meio. Com 200px sobravam 96px por opção para o ícone de 16px, o espaço de 7px e
 * o rótulo em negrito (cerca de 61px) mais 12px de respiro: o ícone encostava na ponta arredondada do thumb, e
 * em 859px, 1240px e 1440px cada opção tinha 6px de folga de cada lado. Com 240px cada opção tem 116px e o
 * conteúdo fica com cerca de 16px de ar em volta do ícone e do rótulo.
 */
export function KindField({
  value,
  onChange,
  showHelp = true,
}: {
  value: ItemKind;
  onChange: (kind: ItemKind) => void;
  showHelp?: boolean;
}) {
  const uid = useId();
  const helpId = `${uid}-help`;
  return (
    <FieldSet
      aria-describedby={showHelp ? helpId : undefined}
      className="gap-0"
    >
      <FieldLegend variant="label" className={DIALOG_LABEL_CLASS}>
        Tipo
      </FieldLegend>
      <Segmented
        label="Tipo do item"
        options={KIND_OPTIONS}
        value={value}
        onValueChange={(id) => {
          if (isItemKind(id)) onChange(id);
        }}
        className="mt-0.5 h-13 w-full min-w-[15rem] bg-accent"
        itemClassName="max-md:my-0"
      />
      {showHelp && (
        <p id={helpId} className={cn(DIALOG_HINT_CLASS, "mt-2.5")}>
          {ITEM_KIND_HELP[value]}
        </p>
      )}
    </FieldSet>
  );
}

const BASE_UNIT_OPTIONS = ITEM_UNITS.map((unit) => ({
  value: unit,
  label: ITEM_UNIT_LABELS[unit],
}));
const UNIT_OPTIONS_WITH_OTHER = [
  ...BASE_UNIT_OPTIONS,
  { value: OTHER_UNIT, label: "Outro…" },
];

export function isUnitChoice(value: string): value is UnitChoice {
  return UNIT_OPTIONS_WITH_OTHER.some((option) => option.value === value);
}

/**
 * A unidade: as oito do cadastro. Só o modal de editar oferece "Outro…" (`allowOther`), para um item
 * cuja unidade não é de nenhuma delas, e então traz o campo "Outra unidade" ao lado.
 */
export function UnitField({
  value,
  onChange,
  other,
  onOtherChange,
  allowOther = false,
  error,
  otherError,
}: {
  value: UnitChoice;
  onChange: (choice: UnitChoice) => void;
  other?: string;
  onOtherChange?: (value: string) => void;
  allowOther?: boolean;
  error?: string;
  otherError?: string;
}) {
  const showOther = allowOther && value === OTHER_UNIT;
  return (
    <div
      className={cn(
        "grid grid-cols-1",
        showOther && "items-start gap-[22px] md:grid-cols-2 md:gap-3",
      )}
    >
      <SelectField
        layout="dialog"
        picker="popup"
        label="Unidade"
        value={value}
        onValueChange={(next) => {
          if (isUnitChoice(next)) onChange(next);
        }}
        options={allowOther ? UNIT_OPTIONS_WITH_OTHER : BASE_UNIT_OPTIONS}
        error={error}
      />
      {showOther && (
        <LabeledInput
          label="Outra unidade"
          value={other ?? ""}
          onChange={(next) => onOtherChange?.(next)}
          error={otherError}
        />
      )}
    </div>
  );
}
