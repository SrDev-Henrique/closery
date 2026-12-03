"use client";

import { useId } from "react";

import {
  DIALOG_FIELD_CLASS,
  DIALOG_INPUT_CLASS,
  DIALOG_LABEL_CLASS,
  DialogFieldError,
} from "@/components/admin/dialogField";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";

// Escolha de um conjunto conhecido: <select> nativo (abre o seletor do aparelho).
// `layout="dialog"` é o campo do modal dos cadastros no visual novo (52px, fundo `accent`, rótulo Geist 14/600 e
// erro com ícone, como o `NameForm layout="dialog"`), que a Equipe e os Itens usam; sem ele é o campo de antes, que Solicitações usa.
export function SelectField({
  id,
  label,
  value,
  onValueChange,
  options,
  description,
  error,
  disabled = false,
  layout = "default",
}: {
  id?: string;
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: readonly { value: string; label: string }[];
  description?: string;
  error?: string;
  disabled?: boolean;
  layout?: "default" | "dialog";
}) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const descriptionId = `${fieldId}-description`;
  const errorId = `${fieldId}-error`;
  const dialog = layout === "dialog";
  const describedBy =
    [description ? descriptionId : null, error ? errorId : null]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <Field
      data-invalid={error ? "true" : undefined}
      className={dialog ? DIALOG_FIELD_CLASS : undefined}
    >
      <FieldLabel
        htmlFor={fieldId}
        className={dialog ? DIALOG_LABEL_CLASS : undefined}
      >
        {label}
      </FieldLabel>
      <NativeSelect
        id={fieldId}
        className="w-full"
        variant={dialog ? "surface" : "default"}
        selectClassName={dialog ? DIALOG_INPUT_CLASS : undefined}
        value={value}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        onChange={(event) => onValueChange(event.target.value)}
      >
        {options.map((option) => (
          <NativeSelectOption key={option.value} value={option.value}>
            {option.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      {description && (
        <FieldDescription id={descriptionId}>{description}</FieldDescription>
      )}
      {error &&
        (dialog ? (
          <DialogFieldError id={errorId}>{error}</DialogFieldError>
        ) : (
          <FieldError id={errorId}>{error}</FieldError>
        ))}
    </Field>
  );
}
