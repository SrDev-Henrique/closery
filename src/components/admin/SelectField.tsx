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
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";

// O gatilho do `Select` do app vestido de campo de formulário: o mesmo desenho do `Input variant="surface"` e do
// `NativeSelect variant="surface"` (raio 16, sem borda, fundo `accent`, texto de 16px na fonte do corpo, foco em
// anel de 2px `foreground`), de largura inteira e com o valor à esquerda. A altura (52 no modal) e o anel do erro
// vêm de `DIALOG_INPUT_CLASS`, como nos outros campos do modal.
const POPUP_TRIGGER_CLASS =
  "h-11 w-full max-w-none rounded-[16px] bg-accent px-4 font-sans text-base font-normal focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none";

// Escolha de um conjunto conhecido. Por padrão é o <select> nativo (abre o seletor do aparelho); com
// `picker="popup"` é o `Select` do app (gatilho de campo, lista em popover com o check na opção marcada, a mesma
// dos filtros de Passagens), sem mudar rótulo, descrição, erro nem valor.
// `layout="dialog"` é o campo do modal dos cadastros no visual novo (52px, fundo `accent`, rótulo Geist 14/600 e
// erro com ícone, como o `NameForm layout="dialog"`); sem ele é o campo de antes, que Solicitações usa.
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
  picker = "native",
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
  picker?: "native" | "popup";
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
      {picker === "popup" ? (
        <Select
          id={fieldId}
          label={label}
          value={value}
          onValueChange={onValueChange}
          options={options}
          disabled={disabled}
          ariaInvalid={Boolean(error)}
          ariaDescribedBy={describedBy}
          popupWidth="anchor"
          itemClassName="max-md:min-h-11"
          className={cn(POPUP_TRIGGER_CLASS, dialog && DIALOG_INPUT_CLASS)}
        />
      ) : (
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
      )}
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
