"use client";

import { Check } from "lucide-react";
import { type FormEvent, useId, useState } from "react";

import { confirmHandoverAction } from "@/app/(app)/passagens/actions";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import type { FieldErrors } from "@/features/admin/result";
import { firstFieldErrors } from "@/features/admin/schemas";
import { CONFIRMATION_NOTE_MAX_LENGTH } from "@/features/handovers/limits";
import { confirmHandoverSchema } from "@/features/handovers/schemas";

// Observação opcional; o servidor normaliza e a confirmação revalida a página
// sozinha (a action chama revalidatePath), então nada de router.refresh aqui.
export function ConfirmReceiptForm({ id }: { id: string }) {
  const uid = useId();
  const { pending, run } = useAdminAction();
  const [note, setNote] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFieldErrors({});
    setFormError(null);

    const parsed = confirmHandoverSchema.safeParse({ id, note });
    if (!parsed.success) {
      setFieldErrors(firstFieldErrors(parsed.error));
      return;
    }

    const result = await run(() => confirmHandoverAction({ id, note }), {
      showError: false,
      success: "Recebimento confirmado.",
    });
    if (!result.ok) {
      setFieldErrors(result.fieldErrors ?? {});
      setFormError(result.fieldErrors?.note ? null : result.message);
    }
  }

  const noteError = fieldErrors.note;

  return (
    <form onSubmit={handleSubmit} noValidate className="border-t pt-[18px]">
      <FieldGroup className="gap-2.5">
        <Field data-invalid={noteError ? true : undefined} className="gap-2.5">
          <FieldLabel
            htmlFor={`${uid}-note`}
            className="text-[14px] leading-[normal] font-semibold"
          >
            Observação do recebimento (opcional)
          </FieldLabel>
          <Textarea
            id={`${uid}-note`}
            variant="surface"
            rows={3}
            maxLength={CONFIRMATION_NOTE_MAX_LENGTH}
            className="min-h-21 rounded-[18px] px-3.5 py-3 leading-[22.5px]"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            aria-invalid={noteError ? true : undefined}
            aria-describedby={noteError ? `${uid}-note-error` : undefined}
          />
          {noteError && (
            <FieldError id={`${uid}-note-error`}>{noteError}</FieldError>
          )}
        </Field>

        {formError && <FieldError>{formError}</FieldError>}

        <Button
          type="submit"
          size="pill-lg"
          className="text-[17px]"
          disabled={pending}
        >
          <Check aria-hidden="true" strokeWidth={2.6} />
          {pending ? "Confirmando…" : "Confirmar recebimento"}
        </Button>
      </FieldGroup>
    </form>
  );
}
