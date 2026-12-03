"use client";

import { type LucideIcon, Package, Sigma } from "lucide-react";
import { type FormEvent, useId, useState } from "react";
import { toast } from "sonner";

import {
  createItemAction,
  updateItemAction,
} from "@/app/(app)/admin/itens/actions";
import {
  DIALOG_FIELD_CLASS,
  DIALOG_HINT_CLASS,
  DIALOG_INPUT_CLASS,
  DIALOG_LABEL_CLASS,
  DialogFieldError,
} from "@/components/admin/dialogField";
import { SelectField } from "@/components/admin/SelectField";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { Button } from "@/components/ui/button";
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
  type ItemFormValues,
  OTHER_UNIT,
  UNIT_MAX_LENGTH,
  type UnitChoice,
} from "@/features/admin/itemOptions";
import type { FieldErrors } from "@/features/admin/result";
import {
  createItemSchema,
  firstFieldErrors,
  updateItemSchema,
} from "@/features/admin/schemas";
import { ITEM_KINDS, type ItemKind } from "@/lib/itemKinds";

type ItemFormProps = {
  sectorId: string;
  initial: ItemFormValues & { id?: string };
  submitLabel: string;
  onDone?: () => void;
};

const UNIT_OPTIONS = [
  ...ITEM_UNITS.map((unit) => ({ value: unit, label: ITEM_UNIT_LABELS[unit] })),
  { value: OTHER_UNIT, label: "Outro…" },
];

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

function isUnitChoice(value: string): value is UnitChoice {
  return UNIT_OPTIONS.some((option) => option.value === value);
}

function isItemKind(value: string): value is ItemKind {
  return ITEM_KINDS.some((kind) => kind === value);
}

// O corpo do modal "Novo item" e "Editar item": nome (campo de 52), unidade (e, com "Outro…", "Outra unidade" ao
// lado), tipo (Controle ou Estoque, nunca vazio) com a ajuda do tipo escolhido e o botão de largura inteira.
export function ItemForm({
  sectorId,
  initial,
  submitLabel,
  onDone,
}: ItemFormProps) {
  const uid = useId();
  const { pending, run } = useAdminAction();
  const [name, setName] = useState(initial.name);
  const [unitChoice, setUnitChoice] = useState<UnitChoice>(initial.unitChoice);
  const [unitOther, setUnitOther] = useState(initial.unitOther);
  const [kind, setKind] = useState(initial.kind);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFieldErrors({});
    setFormError(null);

    const values = { name, unitChoice, unitOther, kind };
    const parsed = initial.id
      ? updateItemSchema.safeParse({ id: initial.id, ...values })
      : createItemSchema.safeParse({ sectorId, ...values });
    if (!parsed.success) {
      setFieldErrors(firstFieldErrors(parsed.error));
      return;
    }

    const result = await run<object>(
      () =>
        initial.id
          ? updateItemAction({ id: initial.id, ...values })
          : createItemAction({ sectorId, ...values }),
      { showError: false },
    );
    if (!result.ok) {
      setFieldErrors(result.fieldErrors ?? {});
      setFormError(result.fieldErrors ? null : result.message);
      return;
    }
    toast.success(initial.id ? "Alterações salvas." : "Item criado.");
    onDone?.();
  }

  const nameError = fieldErrors.name;
  const otherError = fieldErrors.unitOther;
  const showOther = unitChoice === OTHER_UNIT;
  const kindHelpId = `${uid}-kind-help`;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-[22px]"
    >
      <Field
        data-invalid={nameError ? true : undefined}
        className={DIALOG_FIELD_CLASS}
      >
        <FieldLabel htmlFor={`${uid}-name`} className={DIALOG_LABEL_CLASS}>
          Nome do item
        </FieldLabel>
        <Input
          id={`${uid}-name`}
          type="text"
          autoComplete="off"
          variant="surface"
          className={DIALOG_INPUT_CLASS}
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? `${uid}-name-error` : undefined}
        />
        {nameError && (
          <DialogFieldError id={`${uid}-name-error`}>
            {nameError}
          </DialogFieldError>
        )}
      </Field>

      {/* "Outra unidade" nasce ao lado da unidade (o modal tem 480 de largura); no celular, embaixo. */}
      <div
        className={
          showOther
            ? "grid grid-cols-1 items-start gap-[22px] md:grid-cols-2 md:gap-3"
            : "grid grid-cols-1"
        }
      >
        <SelectField
          layout="dialog"
          label="Unidade"
          value={unitChoice}
          onValueChange={(value) => {
            if (isUnitChoice(value)) setUnitChoice(value);
          }}
          options={UNIT_OPTIONS}
          error={fieldErrors.unitChoice}
        />

        {showOther && (
          <Field
            data-invalid={otherError ? true : undefined}
            className={DIALOG_FIELD_CLASS}
          >
            <FieldLabel
              htmlFor={`${uid}-unitOther`}
              className={DIALOG_LABEL_CLASS}
            >
              Outra unidade
            </FieldLabel>
            <Input
              id={`${uid}-unitOther`}
              type="text"
              autoComplete="off"
              variant="surface"
              className={DIALOG_INPUT_CLASS}
              maxLength={UNIT_MAX_LENGTH}
              value={unitOther}
              onChange={(event) => setUnitOther(event.target.value)}
              aria-invalid={otherError ? true : undefined}
              aria-describedby={
                otherError ? `${uid}-unitOther-error` : undefined
              }
            />
            {otherError && (
              <DialogFieldError id={`${uid}-unitOther-error`}>
                {otherError}
              </DialogFieldError>
            )}
          </Field>
        )}
      </div>

      <FieldSet aria-describedby={kindHelpId} className="gap-0">
        <FieldLegend variant="label" className={DIALOG_LABEL_CLASS}>
          Tipo
        </FieldLegend>
        <Segmented
          label="Tipo do item"
          options={KIND_OPTIONS}
          value={kind}
          onValueChange={(id) => {
            if (isItemKind(id)) setKind(id);
          }}
          // Trilho de 52 no `accent` (o `seg` some no modal escuro: é a cor do próprio painel); o item de 44 já
          // é o alvo de toque e preenche o trilho por dentro, então no celular não há a margem negativa do padrão.
          className="mt-0.5 h-13 w-full bg-accent"
          itemClassName="max-md:my-0"
        />
        <p id={kindHelpId} className={`${DIALOG_HINT_CLASS} mt-2.5`}>
          {ITEM_KIND_HELP[kind]}
        </p>
      </FieldSet>

      {formError && <DialogFieldError>{formError}</DialogFieldError>}

      <Button
        type="submit"
        size="pill-lg"
        className="w-full"
        disabled={pending}
      >
        {submitLabel}
      </Button>
    </form>
  );
}
