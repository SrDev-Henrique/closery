"use client";

import { Moon } from "lucide-react";
import { type FormEvent, useId, useState } from "react";
import { toast } from "sonner";

import {
  createShiftAction,
  updateShiftAction,
} from "@/app/(app)/admin/turnos/actions";
import {
  DIALOG_FIELD_CLASS,
  DIALOG_HINT_CLASS,
  DIALOG_INPUT_CLASS,
  DIALOG_LABEL_CLASS,
  DialogFieldError,
} from "@/components/admin/dialogField";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { FieldErrors } from "@/features/admin/result";
import {
  createShiftSchema,
  firstFieldErrors,
  updateShiftSchema,
} from "@/features/admin/schemas";
import {
  formatOverlapWarning,
  type OverlapWarning,
} from "@/features/admin/shiftRules";
import type { ShiftFormDefaults } from "@/features/admin/shifts";
import { parseTimeOfDay } from "@/features/admin/timeOfDay";
import { cn } from "@/lib/utils";

type ShiftFormProps = {
  sectorId: string;
  initial: ShiftFormDefaults & { id?: string };
  submitLabel: string;
  onDone?: () => void;
};

const MAX_WARNING_TOASTS = 3;

// Os horários em Geist Mono 16, como o protótipo: a hora é número, e os algarismos alinham.
const TIME_INPUT_CLASS = cn(DIALOG_INPUT_CLASS, "font-mono tabular-nums");

function toastWarnings(warnings: readonly OverlapWarning[]): void {
  for (const warning of warnings.slice(0, MAX_WARNING_TOASTS)) {
    toast.warning(formatOverlapWarning(warning));
  }
}

// O corpo do modal "Novo turno" e "Editar turno": nome (campo de 52), início e fim lado a lado e a dica da
// meia-noite. A sobreposição não bloqueia: depois de salvar vira toast, e a linha da lista guarda o aviso.
export function ShiftForm({
  sectorId,
  initial,
  submitLabel,
  onDone,
}: ShiftFormProps) {
  const uid = useId();
  const { pending, run } = useAdminAction();
  const [name, setName] = useState(initial.name);
  const [startsAt, setStartsAt] = useState(initial.startsAt);
  const [endsAt, setEndsAt] = useState(initial.endsAt);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const start = parseTimeOfDay(startsAt);
  const end = parseTimeOfDay(endsAt);
  const crosses = start !== null && end !== null && end < start;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFieldErrors({});
    setFormError(null);

    const values = { name, startsAt, endsAt };
    const parsed = initial.id
      ? updateShiftSchema.safeParse({ id: initial.id, ...values })
      : createShiftSchema.safeParse({ sectorId, ...values });
    if (!parsed.success) {
      setFieldErrors(firstFieldErrors(parsed.error));
      return;
    }

    const result = await run<{ warnings: OverlapWarning[] }>(
      () =>
        initial.id
          ? updateShiftAction({ id: initial.id, ...values })
          : createShiftAction({ sectorId, ...values }),
      { showError: false },
    );
    if (!result.ok) {
      setFieldErrors(result.fieldErrors ?? {});
      setFormError(result.fieldErrors ? null : result.message);
      return;
    }
    toast.success(initial.id ? "Alterações salvas." : "Turno criado.");
    toastWarnings(result.warnings);
    onDone?.();
  }

  const errorId = (field: string) => `${uid}-${field}-error`;
  const hintId = `${uid}-hint`;
  // O erro do campo vem antes da dica; o `Fim` leva a dica da meia-noite, que fala dele.
  const describedBy = (field: "name" | "startsAt" | "endsAt") => {
    const ids = [
      fieldErrors[field] ? errorId(field) : null,
      field === "endsAt" ? hintId : null,
    ].filter(Boolean);
    return ids.length > 0 ? ids.join(" ") : undefined;
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-[22px]"
    >
      <Field
        data-invalid={fieldErrors.name ? true : undefined}
        className={DIALOG_FIELD_CLASS}
      >
        <FieldLabel htmlFor={`${uid}-name`} className={DIALOG_LABEL_CLASS}>
          Nome do turno
        </FieldLabel>
        <Input
          id={`${uid}-name`}
          type="text"
          autoComplete="off"
          variant="surface"
          className={DIALOG_INPUT_CLASS}
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-invalid={fieldErrors.name ? true : undefined}
          aria-describedby={describedBy("name")}
        />
        {fieldErrors.name && (
          <DialogFieldError id={errorId("name")}>
            {fieldErrors.name}
          </DialogFieldError>
        )}
      </Field>

      <div className="flex flex-col gap-2.5">
        <div className="grid grid-cols-2 items-start gap-3">
          <Field
            data-invalid={fieldErrors.startsAt ? true : undefined}
            className={DIALOG_FIELD_CLASS}
          >
            <FieldLabel
              htmlFor={`${uid}-startsAt`}
              className={DIALOG_LABEL_CLASS}
            >
              Início
            </FieldLabel>
            <Input
              id={`${uid}-startsAt`}
              type="time"
              step={60}
              variant="surface"
              className={TIME_INPUT_CLASS}
              value={startsAt}
              onChange={(event) => setStartsAt(event.target.value)}
              aria-invalid={fieldErrors.startsAt ? true : undefined}
              aria-describedby={describedBy("startsAt")}
            />
            {fieldErrors.startsAt && (
              <DialogFieldError id={errorId("startsAt")}>
                {fieldErrors.startsAt}
              </DialogFieldError>
            )}
          </Field>
          <Field
            data-invalid={fieldErrors.endsAt ? true : undefined}
            className={DIALOG_FIELD_CLASS}
          >
            <FieldLabel
              htmlFor={`${uid}-endsAt`}
              className={DIALOG_LABEL_CLASS}
            >
              Fim
            </FieldLabel>
            <Input
              id={`${uid}-endsAt`}
              type="time"
              step={60}
              variant="surface"
              className={TIME_INPUT_CLASS}
              value={endsAt}
              onChange={(event) => setEndsAt(event.target.value)}
              aria-invalid={fieldErrors.endsAt ? true : undefined}
              aria-describedby={describedBy("endsAt")}
            />
            {fieldErrors.endsAt && (
              <DialogFieldError id={errorId("endsAt")}>
                {fieldErrors.endsAt}
              </DialogFieldError>
            )}
          </Field>
        </div>

        <p id={hintId} className={DIALOG_HINT_CLASS}>
          Fim menor que o início atravessa a meia-noite.
        </p>
        {crosses && (
          <output className="flex items-center gap-2 text-[13.5px] leading-[normal] font-semibold">
            <Moon aria-hidden="true" className="size-4 flex-none" />
            Atravessa a meia-noite.
          </output>
        )}
      </div>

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
