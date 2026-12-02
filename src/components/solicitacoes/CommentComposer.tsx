"use client";

import { type FormEvent, useEffect, useId, useRef, useState } from "react";

import { addCommentAction } from "@/app/(app)/solicitacoes/actions";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { codePointLength } from "@/features/handovers/fieldRules";
import { COMMENT_MAX_LENGTH } from "@/features/requests/limits";
import { addCommentSchema } from "@/features/requests/schemas";

// A pele de cada tela (classes inteiras). Página: bloco com o contorno de 1,5px, textarea `accent` de 96,
// contador à esquerda e "Comentar" de 46 à direita. Preview: bloco `accent`, textarea `card` de 84, sem
// contador e "Comentar" de 44 abaixo. O `leading-[1.45]` do textarea vem depois do `text-base` da base.
// O opacity .45 do desabilitado vence o .50 do `Button`.
const LAYOUT = {
  page: {
    form: "flex flex-col gap-2.5 rounded-3xl p-4 shadow-[inset_0_0_0_1.5px_var(--border)]",
    tone: "accent",
    textarea: "min-h-24 rounded-[16px] px-3.5 py-3 leading-[1.45]",
    submit: "h-[46px] px-[22px] text-[15px] disabled:opacity-45",
  },
  sheet: {
    form: "flex flex-col gap-2.5 rounded-3xl bg-accent p-3.5",
    tone: "card",
    textarea: "min-h-[84px] rounded-[16px] px-3.5 py-3 leading-[1.45]",
    submit: "self-start px-5 disabled:opacity-45",
  },
} as const;

// Compositor de comentário: limpa só no sucesso; o erro fica no campo e o
// texto digitado nunca se perde (ui-rules §2.7).
export function CommentComposer({
  requestId,
  layout,
}: {
  requestId: string;
  layout: "page" | "sheet";
}) {
  const style = LAYOUT[layout];
  const fieldId = useId();
  const counterId = `${fieldId}-count`;
  const errorId = `${fieldId}-error`;
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { pending, run } = useAdminAction();
  const empty = body.trim() === "";
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const wasPending = useRef(false);

  // O textarea fica `disabled` com o envio em voo e o foco cai no body: ao terminar (sucesso ou erro)
  // ele volta para o campo, para quem usa teclado seguir escrevendo.
  useEffect(() => {
    if (wasPending.current && !pending) textareaRef.current?.focus();
    wasPending.current = pending;
  }, [pending]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const parsed = addCommentSchema.safeParse({ requestId, body });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? null);
      return;
    }
    setError(null);
    const result = await run(() => addCommentAction({ requestId, body }), {
      showError: false,
      success: "Comentário adicionado.",
    });
    if (result.ok) {
      setBody("");
    } else {
      setError(result.fieldErrors?.body ?? result.message);
    }
  }

  const describedBy =
    [layout === "page" ? counterId : null, error ? errorId : null]
      .filter((id) => id !== null)
      .join(" ") || undefined;

  const submit = (
    <Button
      type="submit"
      size="pill-sm"
      className={style.submit}
      disabled={pending || empty}
    >
      {pending ? "Comentando…" : "Comentar"}
    </Button>
  );

  return (
    <form onSubmit={handleSubmit} className={style.form} noValidate>
      <Field data-invalid={error ? "true" : undefined} className="gap-2.5">
        <FieldLabel
          htmlFor={fieldId}
          className="px-1 font-mono text-[11px] leading-[normal] font-medium tracking-[0.06em] text-muted-foreground uppercase"
        >
          Novo comentário
        </FieldLabel>
        <Textarea
          id={fieldId}
          ref={textareaRef}
          variant="surface"
          tone={style.tone}
          className={style.textarea}
          rows={3}
          maxLength={COMMENT_MAX_LENGTH}
          placeholder="Escreva para a equipe do setor"
          value={body}
          disabled={pending}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(event) => setBody(event.target.value)}
        />
        {error && (
          <FieldError id={errorId} className="text-danger-foreground">
            {error}
          </FieldError>
        )}
      </Field>
      {layout === "page" ? (
        <div className="flex items-center justify-between gap-2.5">
          <span
            id={counterId}
            className="px-1 font-mono text-[12px] leading-[normal] font-medium text-muted-foreground"
          >
            {codePointLength(body)}/{COMMENT_MAX_LENGTH}
          </span>
          {submit}
        </div>
      ) : (
        submit
      )}
    </form>
  );
}
