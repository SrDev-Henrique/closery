"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useId, useState } from "react";
import { toast } from "sonner";

import { cancelRequestAction } from "@/app/(app)/solicitacoes/actions";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { CANCEL_REASON_MAX_LENGTH } from "@/features/requests/limits";
import { cancelRequestSchema } from "@/features/requests/schemas";
import { isStaleScreenCode } from "@/features/requests/staleScreen";
import type { RequestStatus } from "@/lib/requestStatuses";

// O formulário do motivo de cancelamento (≤ 500). Não sabe onde mora: o dono
// (o `CancelRequestDialog` hoje) fecha no `onDone` e no `onCancel`. Só chama
// `onDone` no sucesso e quando a tela estava velha (toast + refresh); qualquer
// outra falha fica aqui, com o texto digitado.
export function CancelReasonForm({
  requestId,
  from,
  onDone,
  onCancel,
  onPendingChange,
}: {
  requestId: string;
  from: RequestStatus;
  onDone: () => void;
  onCancel: () => void;
  onPendingChange?: (pending: boolean) => void;
}) {
  const router = useRouter();
  const fieldId = useId();
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [footerError, setFooterError] = useState<string | null>(null);
  const { pending, run } = useAdminAction();

  useEffect(() => {
    onPendingChange?.(pending);
  }, [pending, onPendingChange]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const parsed = cancelRequestSchema.safeParse({
      id: requestId,
      from,
      reason,
    });
    if (!parsed.success) {
      setReasonError(parsed.error.issues[0]?.message ?? null);
      return;
    }
    setReasonError(null);
    setFooterError(null);
    const result = await run(
      () => cancelRequestAction({ id: requestId, from, reason }),
      { showError: false, success: "Solicitação cancelada." },
    );
    if (result.ok) {
      onDone();
      return;
    }
    if (isStaleScreenCode(result.code)) {
      toast.error(result.message);
      onDone();
      router.refresh();
      return;
    }
    if (result.fieldErrors?.reason) {
      setReasonError(result.fieldErrors.reason);
      return;
    }
    setFooterError(result.message);
  }

  return (
    <form
      id={`${fieldId}-form`}
      onSubmit={handleSubmit}
      className="flex flex-col gap-4"
      noValidate
    >
      <Field data-invalid={reasonError ? "true" : undefined}>
        <FieldLabel htmlFor={fieldId}>Motivo do cancelamento</FieldLabel>
        <Textarea
          id={fieldId}
          className="text-base md:text-base"
          rows={3}
          maxLength={CANCEL_REASON_MAX_LENGTH}
          value={reason}
          disabled={pending}
          aria-invalid={reasonError ? true : undefined}
          onChange={(event) => setReason(event.target.value)}
        />
        <FieldDescription>Obrigatório.</FieldDescription>
        {reasonError && <FieldError>{reasonError}</FieldError>}
      </Field>
      <FieldError>{footerError}</FieldError>
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          size="pill-dialog"
          className="border"
          disabled={pending}
          onClick={onCancel}
        >
          Voltar
        </Button>
        <Button
          type="submit"
          variant="destructive"
          size="pill-dialog"
          disabled={pending}
        >
          {pending ? "Cancelando…" : "Cancelar solicitação"}
        </Button>
      </DialogFooter>
    </form>
  );
}
