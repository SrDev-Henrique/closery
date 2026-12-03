"use client";

import { cn } from "cn";
import { CircleAlert, Eye, EyeOff, Loader2 } from "lucide-react";
import { type ComponentProps, type ReactNode, useId, useState } from "react";

import { authButtonClass } from "@/components/auth/authButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

// Peças de formulário das telas de acesso (Entrar, Redefinir senha, Convite). Só visual e acessibilidade:
// nenhuma regra de autenticação mora aqui. Erro de campo, bloco de erro e botões seguem o handoff do
// acesso; as cores vêm dos tokens (`--dang`=`danger`, `--dangInk`=`danger-foreground`, `--surface2`=`accent`).

// Une ids de `aria-describedby` sem repetir (o `error` do campo e um `aria-describedby` externo podem
// apontar para o mesmo id).
function mergeIds(...ids: (string | false | null | undefined)[]) {
  const tokens = ids.flatMap((id) => (id ? id.split(/\s+/) : []));
  return tokens.length > 0 ? [...new Set(tokens)].join(" ") : undefined;
}

/** Erro do campo, logo abaixo do input: `CircleAlert` de 16px e o texto (14px, `danger-foreground`).
 *  `role="alert"`: o leitor de tela anuncia quando aparece. */
export function AuthFieldError({
  id,
  className,
  children,
}: {
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <p
      id={id}
      role="alert"
      className={cn(
        "flex items-start gap-2 text-sm leading-[1.45] text-danger-foreground",
        className,
      )}
    >
      <CircleAlert
        aria-hidden="true"
        strokeWidth={2.4}
        className="mt-0.5 size-4 shrink-0"
      />
      {children}
    </p>
  );
}

/** Erro em bloco (tudo o que não é erro de um campo): `danger` com a tinta `danger-foreground`, raio 18,
 *  padding 14/16, 14.5px e `CircleAlert` de 17px. `role="alert"`. */
export function AuthErrorBlock({
  id,
  className,
  children,
}: {
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <p
      id={id}
      role="alert"
      className={cn(
        "flex items-start gap-2.5 rounded-2xl bg-danger px-4 py-3.5 text-[14.5px] leading-[1.45] text-danger-foreground",
        className,
      )}
    >
      <CircleAlert
        aria-hidden="true"
        strokeWidth={2.4}
        className="mt-px size-[17px] shrink-0"
      />
      {children}
    </p>
  );
}

// O input de 52px: sem borda, raio 16, `accent`, 16px (o `Input variant="surface"` já dá raio, fundo e
// 16px). O foco é um anel INSET de 2px em `foreground` (sem outline); o erro, um anel inset de 2px em
// `danger-foreground` que o foco troca por `foreground` (no protótipo o foco vence o erro).
const AUTH_INPUT_CLASS =
  "h-[52px] focus-visible:ring-inset aria-invalid:ring-2 aria-invalid:ring-inset aria-invalid:ring-danger-foreground focus-visible:aria-invalid:ring-foreground";

type AuthFieldProps = Omit<ComponentProps<"input">, "className"> & {
  /** O rótulo (Geist 600 14px), ligado ao input por `htmlFor`/`id`. */
  label: ReactNode;
  /** A mensagem de erro DESTE campo: aparece abaixo do input, marca `aria-invalid` e entra no
   *  `aria-describedby`. Ausente = sem erro (um erro em bloco fica fora, em `AuthErrorBlock`). */
  error?: ReactNode;
  /** O id da mensagem de erro (padrão `${id}-error`): passe o id fixo que o código de hoje já usa. */
  errorId?: string;
  /** Texto de apoio abaixo do input (13.5px, `muted-foreground`), no `aria-describedby`. Aceita ReactNode:
   *  a regra dos 8 caracteres da senha nova entra por aqui. */
  hint?: ReactNode;
  /** Elemento posicionado sobre o input (o olho do `PasswordField`): o contêiner do input é `relative`. */
  adornment?: ReactNode;
  /** Vai no contêiner do campo (rótulo + input + apoio + erro). */
  className?: string;
  /** Vai no `<input>`. */
  inputClassName?: string;
};

/** Rótulo + input de 52px + apoio + erro, em coluna com gap 8. O `id` vem de `useId` se não for passado.
 *  `aria-describedby` externo (o erro em bloco de Entrar: `signin-error`) é somado ao do campo. O resto das
 *  props vai para o `<input>` (`type`, `name`, `autoComplete`, `required`, `value`, `onChange`, `ref`…). */
export function AuthField({
  label,
  error,
  errorId: errorIdProp,
  hint,
  adornment,
  className,
  inputClassName,
  id: idProp,
  "aria-invalid": ariaInvalid,
  "aria-describedby": describedByProp,
  ...inputProps
}: AuthFieldProps) {
  const generatedId = useId();
  const id = idProp ?? generatedId;
  const errorId = errorIdProp ?? `${id}-error`;
  const hintId = `${id}-hint`;
  const hasError = Boolean(error);

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={id} className="text-sm leading-[normal] font-semibold">
        {label}
      </label>
      <div className="relative">
        <Input
          {...inputProps}
          id={id}
          variant="surface"
          aria-invalid={hasError ? true : ariaInvalid}
          aria-describedby={mergeIds(
            hasError && errorId,
            hint ? hintId : null,
            describedByProp,
          )}
          className={cn(AUTH_INPUT_CLASS, inputClassName)}
        />
        {adornment}
      </div>
      {hint ? (
        <div
          id={hintId}
          className="text-[13.5px] leading-[normal] text-muted-foreground"
        >
          {hint}
        </div>
      ) : null}
      {hasError ? <AuthFieldError id={errorId}>{error}</AuthFieldError> : null}
    </div>
  );
}

type PasswordFieldProps = Omit<AuthFieldProps, "type" | "adornment"> & {
  /** Controla se a senha está visível (o olho de um campo que mostra e esconde DOIS campos). Sem ela o
   *  campo guarda o próprio estado, começando escondido. */
  visible?: boolean;
  onVisibleChange?: (visible: boolean) => void;
};

/** `AuthField` de senha: o `type` alterna entre `password` e `text` pelo olho (botão de 44×44 no canto
 *  direito do input, padding direito de 56px no input). O olho tem `aria-label` "Mostrar senha" /
 *  "Esconder senha" (o que o clique FARÁ), `aria-pressed` (senha visível) e tooltip com o mesmo texto.
 *  O campo de confirmação de um olho só é um `AuthField` com `type` controlado pelo mesmo estado. */
export function PasswordField({
  visible,
  onVisibleChange,
  inputClassName,
  ...props
}: PasswordFieldProps) {
  const [ownVisible, setOwnVisible] = useState(false);
  const shown = visible ?? ownVisible;
  const label = shown ? "Esconder senha" : "Mostrar senha";
  const Icon = shown ? EyeOff : Eye;

  function toggle() {
    if (visible === undefined) setOwnVisible(!shown);
    onVisibleChange?.(!shown);
  }

  return (
    <AuthField
      autoCapitalize="none"
      spellCheck={false}
      {...props}
      type={shown ? "text" : "password"}
      inputClassName={cn("pr-14", inputClassName)}
      adornment={
        <Tooltip>
          <TooltipTrigger
            // Com `id` no campo, o gatilho também tem um fixo: um formulário que só aparece depois da
            // hidratação (a redefinição lê o token no fragmento) não pode gerar `_r_` no cliente.
            id={props.id ? `${props.id}-reveal` : undefined}
            render={
              <button
                type="button"
                aria-label={label}
                aria-pressed={shown}
                onClick={toggle}
                className="absolute top-1 right-1 grid size-11 place-items-center rounded-full text-muted-foreground outline-none hover:bg-card hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            }
          >
            <Icon
              aria-hidden="true"
              strokeWidth={2.2}
              className="size-[18px]"
            />
          </TooltipTrigger>
          <TooltipContent>{label}</TooltipContent>
        </Tooltip>
      }
    />
  );
}

type AuthButtonProps = Omit<
  ComponentProps<typeof Button>,
  "variant" | "size"
> & {
  /** `primary` (54px, o enviar do formulário; padrão) ou `alt` (52px, jeito alternativo no cartão). */
  tone?: "primary" | "alt";
  /** Ícone de 18px à esquerda do texto (o logo do provedor, a chave da passkey). */
  icon?: ReactNode;
  /** ESTA ação está em curso: o `Loader2` gira no lugar do ícone, `aria-disabled` e cursor `progress`.
   *  Quem chama troca o texto ("Entrando…"). */
  pending?: boolean;
  /** OUTRA ação está em curso: `opacity-50`, `aria-disabled` e cursor `progress`. */
  blocked?: boolean;
};

/** Botão do cartão de acesso. Em curso (`pending` ou `blocked`) usa `aria-disabled` em vez de `disabled`
 *  (o foco fica no botão) e IGNORA o clique: não chama o `onClick` e, num `type="submit"`, o
 *  `preventDefault` impede o envio. O `primary` leva `mt-1`: o 4px do protótipo entre o gap de 18 do
 *  formulário e o botão (um `className="mt-0"` o tira). Para um `<Link>` estilizado como botão, use
 *  `authButtonClass`. */
export function AuthButton({
  tone = "primary",
  icon,
  pending = false,
  blocked = false,
  className,
  children,
  onClick,
  ...props
}: AuthButtonProps) {
  const inactive = pending || blocked;
  // `variant` e `size` entram também em `authButtonClass`: o `Button` os soma de novo e o twMerge tira a
  // repetição. Eles precisam estar nas props só para o `size` padrão (com `max-md:h-11`) não vazar.
  return (
    <Button
      {...props}
      variant={tone === "primary" ? "default" : "accent"}
      size="pill-md"
      aria-disabled={inactive || undefined}
      onClick={(event) => {
        if (inactive) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
      className={cn(
        authButtonClass(tone),
        tone === "primary" && "mt-1",
        inactive && "cursor-progress aria-disabled:hover:brightness-100",
        blocked && "opacity-50",
        className,
      )}
    >
      {pending ? (
        <Loader2
          aria-hidden="true"
          className="size-[18px] stroke-[2.4] animate-spin [animation-duration:0.8s] motion-reduce:animate-none"
        />
      ) : (
        icon
      )}
      {children}
    </Button>
  );
}
