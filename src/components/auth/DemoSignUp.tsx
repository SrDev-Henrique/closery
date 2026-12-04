"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";

import { AuthCard, AuthCardFooter } from "@/components/auth/AuthCard";
import {
  AuthButton,
  AuthErrorBlock,
  AuthField,
  PasswordField,
} from "@/components/auth/AuthFields";
import { DemoNote, DemoSwitchPrompt } from "@/components/auth/DemoNote";
import { PrivacyLink } from "@/components/privacy/PrivacyLink";
import {
  DEMO_SIGNUP_NOTE,
  DEMO_SWITCH_TO_SIGNIN_LABEL,
  DEMO_SWITCH_TO_SIGNIN_PROMPT,
} from "@/features/demo/copy";
import { authClient } from "@/lib/auth/client";
import {
  type AuthFormError,
  authFormError,
  errorCodeOf,
} from "./authFormError";

type DemoSignUpProps = {
  /** "Já tem conta? Entrar": volta ao cartão de entrada, no mesmo lugar da página. */
  onSignIn: () => void;
};

// Um erro por vez, então um id fixo serve ao erro do campo e ao bloco (`aria-describedby` do campo).
const ERROR_ID = "demo-signup-error";
const PASSWORD_HINT = "Pelo menos 8 caracteres.";

// O cadastro aberto da demonstração (sem convite): nome, e-mail e senha, direto no `signUp.email` do Better Auth. O
// servidor decide tudo (a conta nasce administradora e sem setor; o e-mail do mundo inventado e o teto de contas
// voltam como `SIGNUP_DEMO_EMAIL_RESERVED` e `SIGNUP_DEMO_LIMIT`, já com texto em `authErrorMessage`). Depois da conta,
// a pessoa segue pelo mesmo caminho do convite: `/bem-vindo` (a oferta de passkey), Configurar perfil e o tour. O
// padrão é o do `InviteSignup`: estado controlado (o React 19 limpa o formulário depois do envio e a pessoa perderia o
// que digitou quando o servidor recusa) e botão em curso com `aria-disabled`. Só existe com `CLOSERY_DEMO=1`.
export function DemoSignUp({ onSignIn }: DemoSignUpProps) {
  const router = useRouter();
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<AuthFormError | null>(null);

  // O cartão só aparece quando a pessoa pede "Criar conta": o foco vai ao primeiro campo (o botão que ela clicou
  // some junto com o cartão de entrada).
  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const { error: signUpError } = await authClient.signUp.email({
        name,
        email,
        password,
      });
      if (signUpError) {
        setError(authFormError(errorCodeOf(signUpError)));
        setPending(false);
        return;
      }
      // Sucesso: o botão fica travado até a navegação terminar.
      router.push("/bem-vindo");
    } catch {
      setError(authFormError(null));
      setPending(false);
    }
  }

  const emailError = error?.field === "email" ? error : null;
  const passwordError = error?.field === "password" ? error : null;
  const blockError = error && error.field === null ? error : null;

  return (
    <AuthCard label="Criar conta">
      <DemoNote>{DEMO_SIGNUP_NOTE}</DemoNote>
      <form onSubmit={handleSubmit} className="flex flex-col gap-[18px]">
        <AuthField
          label="Nome"
          name="name"
          type="text"
          autoComplete="name"
          required
          ref={nameRef}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <AuthField
          label="E-mail"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={emailError?.message}
          errorId={ERROR_ID}
        />
        <PasswordField
          label="Senha"
          name="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={passwordError?.message}
          errorId={ERROR_ID}
          hint={passwordError ? undefined : PASSWORD_HINT}
        />

        {blockError ? (
          <AuthErrorBlock id={ERROR_ID}>{blockError.message}</AuthErrorBlock>
        ) : null}

        <AuthButton type="submit" pending={pending}>
          {pending ? "Criando conta…" : "Criar conta"}
        </AuthButton>
      </form>

      <AuthCardFooter>
        <DemoSwitchPrompt
          prompt={DEMO_SWITCH_TO_SIGNIN_PROMPT}
          label={DEMO_SWITCH_TO_SIGNIN_LABEL}
          onClick={() => {
            if (!pending) onSignIn();
          }}
        />
        <PrivacyLink className="inline-flex min-h-11 items-center text-[14.5px]" />
      </AuthCardFooter>
    </AuthCard>
  );
}
