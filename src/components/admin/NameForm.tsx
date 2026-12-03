"use client";

import { type FormEvent, type ReactNode, useId, useState } from "react";

import {
  DIALOG_FIELD_CLASS,
  DIALOG_HINT_CLASS,
  DIALOG_INPUT_CLASS,
  DIALOG_LABEL_CLASS,
  DialogFieldError,
} from "@/components/admin/dialogField";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { validateName } from "@/features/admin/names";
import type { AdminResult } from "@/features/admin/result";

const LABELS = {
  setor: "Nome do setor",
  destino: "Nome do destino",
} as const;

// Formulário controlado de um único nome (criar ou renomear setor/destino).
// O texto só é limpo no sucesso: se o servidor recusar, a pessoa não perde o
// que digitou (ui-rules §3).
export function NameForm({
  entity,
  initialName,
  submitLabel,
  onSubmit,
  successMessage,
  onDone,
  layout = "inline",
  placeholder,
  hint,
  children,
}: {
  entity: "setor" | "destino";
  initialName: string;
  submitLabel: string;
  onSubmit: (name: string) => Promise<AdminResult<object>>;
  successMessage?: string;
  onDone?: () => void;
  // `inline` é o formulário de antes (cartão da página). `dialog` é o do modal dos cadastros no visual novo:
  // campo de 52px, erro com ícone e botão de largura inteira (`pill-lg`).
  layout?: "inline" | "dialog";
  // Texto de exemplo do campo vazio ("Ex.: Almoxarifado").
  placeholder?: string;
  // Ajuda embaixo do campo, ligada a ele por `aria-describedby` ("Vale para todos os setores.").
  hint?: string;
  // Controles extras do mesmo formulário (ex.: a cor do setor), entre o nome e o botão.
  children?: ReactNode;
}) {
  const fieldId = useId();
  const errorId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;
  const dialog = layout === "dialog";
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const { pending, run } = useAdminAction();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const checked = validateName(name);
    if (!checked.ok) {
      setError(checked.message);
      return;
    }

    const result = await run(() => onSubmit(checked.name), {
      success: successMessage,
      showError: false,
    });
    if (result.ok) {
      setError(null);
      setName(initialName === "" ? "" : checked.name);
      onDone?.();
    } else {
      setError(result.fieldErrors?.name ?? result.message);
    }
  }

  const describedBy =
    [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") ||
    undefined;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={
        dialog ? "flex flex-col gap-[22px]" : "flex flex-col items-start gap-3"
      }
    >
      <Field
        data-invalid={error ? "true" : undefined}
        className={dialog ? DIALOG_FIELD_CLASS : "max-w-md"}
      >
        <FieldLabel
          htmlFor={fieldId}
          className={dialog ? DIALOG_LABEL_CLASS : undefined}
        >
          {LABELS[entity]}
        </FieldLabel>
        <Input
          id={fieldId}
          name="name"
          value={name}
          autoComplete="off"
          placeholder={placeholder}
          variant={dialog ? "surface" : "default"}
          className={dialog ? DIALOG_INPUT_CLASS : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(event) => {
            setName(event.target.value);
            setError(null);
          }}
        />
        {error &&
          (dialog ? (
            <DialogFieldError id={errorId}>{error}</DialogFieldError>
          ) : (
            <FieldError id={errorId}>{error}</FieldError>
          ))}
        {hint && (
          <p id={hintId} className={DIALOG_HINT_CLASS}>
            {hint}
          </p>
        )}
      </Field>
      {children}
      <Button
        type="submit"
        size={dialog ? "pill-lg" : undefined}
        className={dialog ? "w-full" : undefined}
        disabled={pending}
      >
        {submitLabel}
      </Button>
    </form>
  );
}
