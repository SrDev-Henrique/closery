"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useId, useState } from "react";

import { correctHandoverAction } from "@/app/(app)/passagens/actions";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { showUndoToast } from "@/components/ui/toast-undo";
import {
  type FieldErrors,
  INVALID_INPUT_MESSAGE,
} from "@/features/admin/result";
import { firstFieldErrors } from "@/features/admin/schemas";
import type { HandoverFormState } from "@/features/handovers/formState";
import {
  applyChange,
  initialValues,
  sameValues,
} from "@/features/handovers/handoverValues";
import { REASON_MAX_LENGTH } from "@/features/handovers/limits";
import { HANDOVER_NOT_FOUND_MESSAGE } from "@/features/handovers/messages";
import { correctHandoverSchema } from "@/features/handovers/schemas";
import type { FieldValues } from "@/features/handovers/types";
import { handoverHref } from "@/features/handovers/urls";

import { HandoverFields } from "./HandoverFields";
import { useNoteDrafts } from "./useNoteDrafts";

// Correção de passagem confirmada (D13): sem salvamento automático. Tudo vai
// de uma vez, com o motivo, e é o servidor que calcula o que mudou.
export function CorrectionForm({
  state,
}: {
  state: HandoverFormState & { mode: "correction" };
}) {
  const uid = useId();
  const router = useRouter();
  const { pending, run } = useAdminAction();
  const [values, setValues] = useState(() => initialValues(state));
  const [reason, setReason] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [discardOpen, setDiscardOpen] = useState(false);
  const noteDrafts = useNoteDrafts();
  // Texto digitado numa observação ainda aberta também é "o que perder" (PD-E6).
  const hasTypedNote = Object.values(noteDrafts.drafts).some(
    (text) => text.trim() !== "",
  );

  // Há o que perder: algum valor mudou, o motivo tem texto (só espaços não conta) ou há observação em edição.
  const dirty =
    !sameValues(values, initialValues(state)) ||
    reason.trim() !== "" ||
    hasTypedNote;

  const lines = [...state.controls, ...state.stock];
  const backHref = state.handoverId
    ? handoverHref(state.handoverId)
    : "/passagens";

  function setNote(itemId: string, value: string) {
    setValues((current) =>
      applyChange(current, { field: "note", itemId, value }),
    );
  }

  function handleNoteConfirm(itemId: string) {
    const text = noteDrafts.confirm(itemId);
    if (text !== undefined) setNote(itemId, text);
  }

  function handleNoteDelete(itemId: string) {
    const previous = values.notes[itemId] ?? "";
    if (previous === "") return;
    setNote(itemId, "");
    showUndoToast({
      message: "Observação excluída.",
      onUndo: () => setNote(itemId, previous),
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    // Nada digitado fica para trás: o que está em edição entra no que vai ser registrado.
    const confirmed = noteDrafts.confirmAll();
    const effective = confirmed.reduce<FieldValues>(
      (current, { itemId, value }) =>
        applyChange(current, { field: "note", itemId, value }),
      values,
    );
    if (confirmed.length > 0) setValues(effective);
    setFieldErrors({});
    setFormError(null);

    const id = state.handoverId;
    if (id === null) {
      setFormError(HANDOVER_NOT_FOUND_MESSAGE);
      return;
    }

    const input = {
      id,
      reason,
      occurrencesText: effective.occurrencesText,
      nextShiftText: effective.nextShiftText,
      items: lines.map((line) => ({
        itemId: line.itemId,
        quantity: effective.quantities[line.itemId] ?? line.quantity,
        note: effective.notes[line.itemId] ?? "",
      })),
    };
    const parsed = correctHandoverSchema.safeParse(input);
    if (!parsed.success) {
      const errors = firstFieldErrors(parsed.error);
      setFieldErrors(errors);
      setFormError(
        errors.reason
          ? null
          : (parsed.error.issues[0]?.message ?? INVALID_INPUT_MESSAGE),
      );
      return;
    }

    const result = await run(() => correctHandoverAction(input), {
      showError: false,
      success: "Correção registrada.",
    });
    if (!result.ok) {
      setFieldErrors(result.fieldErrors ?? {});
      setFormError(result.fieldErrors?.reason ? null : result.message);
      return;
    }
    router.push(handoverHref(id));
  }

  const reasonError = fieldErrors.reason;

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FieldGroup>
        <HandoverFields
          controls={state.controls}
          stock={state.stock}
          values={values}
          onChange={(change) =>
            setValues((current) => applyChange(current, change))
          }
          onCommit={() => {}}
          noteDrafts={noteDrafts}
          onNoteConfirm={handleNoteConfirm}
          onNoteDelete={handleNoteDelete}
          disabled={pending}
          canManageCatalog={false}
          itemsHref={`/admin/itens?setor=${state.ref.sectorId}`}
        />

        <section className="flex flex-col gap-2 rounded-[32px] bg-card p-8 max-md:p-5.5">
          <Field data-invalid={reasonError ? true : undefined}>
            <FieldLabel
              htmlFor={`${uid}-reason`}
              className="text-[14px] font-semibold"
            >
              Motivo da correção
            </FieldLabel>
            <FieldDescription className="text-[14px]">
              Obrigatório. Aparece na lista de correções.
            </FieldDescription>
            <Textarea
              id={`${uid}-reason`}
              maxLength={REASON_MAX_LENGTH}
              className="min-h-21 rounded-[18px] bg-accent dark:bg-accent dark:disabled:bg-accent p-3.5 text-base md:text-base leading-[1.5] outline-none"
              value={reason}
              disabled={pending}
              onChange={(event) => setReason(event.target.value)}
              aria-invalid={reasonError ? true : undefined}
              aria-describedby={reasonError ? `${uid}-reason-error` : undefined}
            />
            {reasonError && (
              <FieldError id={`${uid}-reason-error`}>{reasonError}</FieldError>
            )}
          </Field>
        </section>

        {formError && <FieldError>{formError}</FieldError>}

        <div className="flex flex-wrap gap-2">
          <Button type="submit" size="pill-md" disabled={pending}>
            {pending ? "Registrando…" : "Registrar correção"}
          </Button>
          <Link
            href={backHref}
            aria-disabled={pending || undefined}
            onClick={(event) => {
              if (
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey ||
                event.button !== 0
              ) {
                return;
              }
              if (pending) {
                event.preventDefault();
                return;
              }
              if (!dirty) return;
              event.preventDefault();
              setDiscardOpen(true);
            }}
            className={buttonVariants({
              variant: "surface",
              size: "pill",
              className:
                "bg-accent aria-disabled:pointer-events-none aria-disabled:opacity-60",
            })}
          >
            Cancelar
          </Link>
        </div>
      </FieldGroup>

      <Dialog open={discardOpen} onOpenChange={setDiscardOpen}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Descartar a correção?</DialogTitle>
            <DialogDescription>
              As alterações e o motivo digitados serão perdidos.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              Continuar corrigindo
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              disabled={pending}
              onClick={() => router.push(backHref)}
            >
              Descartar correção
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  );
}
