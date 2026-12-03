import { CircleAlert } from "lucide-react";
import type { ComponentProps } from "react";

import { FieldError } from "@/components/ui/field";

// As peças dos campos do modal dos cadastros no visual novo (`NameForm layout="dialog"`, `ShiftForm`): o campo de
// 52px com o anel de 2px em `danger-foreground` quando inválido (o `Input surface` traz o fundo `accent`, o raio
// 16 e o foco), o rótulo Geist 14/600 que não fica vermelho com o campo (o `Field` pinta o texto de `destructive`
// quando inválido), a ajuda e o erro com ícone. Quem monta o formulário só escolhe o que entra e a ordem.
export const DIALOG_FIELD_CLASS = "data-[invalid=true]:text-foreground";
export const DIALOG_LABEL_CLASS = "text-sm leading-[normal] font-semibold";
export const DIALOG_INPUT_CLASS =
  "h-13 aria-invalid:inset-ring-2 aria-invalid:inset-ring-danger-foreground";
export const DIALOG_HINT_CLASS =
  "text-[13.5px] leading-[normal] text-muted-foreground";

// O erro do campo: `role="alert"` do `FieldError`, com o `CircleAlert` na frente e a tinta `danger-foreground`.
export function DialogFieldError({
  children,
  ...props
}: Omit<ComponentProps<typeof FieldError>, "className">) {
  return (
    <FieldError
      {...props}
      className="flex items-start gap-2 text-[13.5px] leading-[1.45] text-danger-foreground"
    >
      <CircleAlert
        aria-hidden="true"
        strokeWidth={2.4}
        className="mt-0.5 size-[15px] flex-none"
      />
      {children}
    </FieldError>
  );
}
