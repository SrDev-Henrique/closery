"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useId, useState } from "react";
import { toast } from "sonner";

import { cancelRequestAction } from "@/app/(app)/solicitacoes/actions";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { codePointLength } from "@/features/handovers/fieldRules";
import { CANCEL_REASON_MAX_LENGTH } from "@/features/requests/limits";
import { cancelRequestSchema } from "@/features/requests/schemas";
import { isStaleScreenCode } from "@/features/requests/staleScreen";
import type { RequestStatus } from "@/lib/requestStatuses";

// O motivo do cancelamento (≤ 500 pontos de código), nas duas peles da F (SF-E14):
// `dialog` (a página, dentro do Dialog) e `inline` (o preview, um bloco no próprio
// painel). A validação, a action e os caminhos de falha são os de sempre: só
// `onDone` (sucesso ou conflito de tela, a tela já foi atualizada) e `onCancel`
// ("Voltar") dizem ao hospedeiro o que fechar. O texto digitado nunca se perde
// numa falha.
const ERROR_TEXT = "text-[13px] leading-[normal] text-danger-foreground";

export function CancelReasonForm({
  requestId,
  from,
  layout = "dialog",
  onDone,
  onCancel,
  onPendingChange,
}: {
  requestId: string;
  from: RequestStatus;
  layout?: "dialog" | "inline";
  onDone: () => void;
  onCancel: () => void;
  onPendingChange?: (pending: boolean) => void;
}) {
  const router = useRouter();
  const fieldId = useId();
  const hintId = `${fieldId}-hint`;
  const countId = `${fieldId}-count`;
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [footerError, setFooterError] = useState<string | null>(null);
  const { pending, run } = useAdminAction();
  const inline = layout === "inline";
  const count = codePointLength(reason);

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

  if (inline) {
    return (
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 rounded-[24px] bg-danger p-[18px]"
        noValidate
      >
        <Field className="gap-3">
          <FieldLabel
            htmlFor={fieldId}
            className="font-heading text-[15px] leading-[normal] font-bold text-danger-foreground"
          >
            Motivo do cancelamento
          </FieldLabel>
          <Textarea
            id={fieldId}
            variant="surface"
            tone="on-danger"
            rows={3}
            maxLength={CANCEL_REASON_MAX_LENGTH}
            placeholder="Por que esta solicitação vai ser cancelada?"
            className="min-h-[84px] rounded-[16px] px-3.5 py-3 leading-[1.45]"
            value={reason}
            disabled={pending}
            aria-invalid={reasonError ? true : undefined}
            aria-describedby={reasonError ? hintId : undefined}
            onChange={(event) => setReason(event.target.value)}
          />
          {reasonError && (
            <FieldError id={hintId} className={ERROR_TEXT}>
              {reasonError}
            </FieldError>
          )}
        </Field>
        <FieldError className={ERROR_TEXT}>{footerError}</FieldError>
        <div className="flex flex-wrap gap-2">
          <Button
            type="submit"
            variant="danger-solid"
            size="pill-sm"
            disabled={pending || reason.trim() === ""}
          >
            {pending ? "Cancelando…" : "Cancelar solicitação"}
          </Button>
          <Button
            type="button"
            variant="surface"
            size="pill-sm"
            disabled={pending}
            onClick={onCancel}
          >
            Voltar
          </Button>
        </div>
      </form>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-[18px]"
      noValidate
    >
      <Field className="gap-2">
        <FieldLabel
          htmlFor={fieldId}
          className="font-mono text-[11px] leading-[normal] font-medium tracking-[0.06em] text-muted-foreground uppercase"
        >
          Motivo do cancelamento
        </FieldLabel>
        <Textarea
          id={fieldId}
          variant="surface"
          tone="accent"
          rows={3}
          maxLength={CANCEL_REASON_MAX_LENGTH}
          className="min-h-24 rounded-[16px] px-3.5 py-3 leading-[1.45] aria-invalid:inset-ring-2 aria-invalid:inset-ring-danger-foreground"
          value={reason}
          disabled={pending}
          aria-invalid={reasonError ? true : undefined}
          aria-describedby={`${hintId} ${countId}`}
          onChange={(event) => setReason(event.target.value)}
        />
        <div className="flex items-start justify-between gap-2.5">
          {reasonError ? (
            <FieldError id={hintId} className={`min-w-0 ${ERROR_TEXT}`}>
              {reasonError}
            </FieldError>
          ) : (
            <span
              id={hintId}
              className="text-[13px] leading-[normal] text-muted-foreground"
            >
              Obrigatório.
            </span>
          )}
          <span
            id={countId}
            className="flex-none font-mono text-[12px] leading-[normal] font-medium text-muted-foreground tabular-nums"
          >
            {`${count}/${CANCEL_REASON_MAX_LENGTH}`}
          </span>
        </div>
      </Field>
      <FieldError className={ERROR_TEXT}>{footerError}</FieldError>
      <DialogFooter>
        <Button
          type="button"
          variant="accent"
          size="pill-dialog"
          disabled={pending}
          onClick={onCancel}
        >
          Voltar
        </Button>
        <Button
          type="submit"
          variant="danger-solid"
          size="pill-dialog"
          disabled={pending}
        >
          {pending ? "Cancelando…" : "Cancelar solicitação"}
        </Button>
      </DialogFooter>
    </form>
  );
}
