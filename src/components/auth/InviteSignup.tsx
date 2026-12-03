"use client";

import { LogIn } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { armInvite } from "@/app/(auth)/convite/[token]/actions";
import {
  AuthButton,
  AuthErrorBlock,
  AuthField,
  PasswordField,
} from "@/components/auth/AuthFields";
import { authButtonClass } from "@/components/auth/authButton";
import { authClient } from "@/lib/auth/client";
import type { SocialProvider } from "@/lib/auth/env";
import {
  type AuthFormError,
  authFormError,
  errorCodeOf,
} from "./authFormError";
import { SocialButtons } from "./SocialButtons";

type InviteSignupProps = {
  token: string;
  providers: readonly SocialProvider[];
  defaultName: string;
  initialErrorCode: string | null;
};

// O código do erro fica junto da mensagem: decisões de interface (o link
// "Entrar") usam o código, nunca o texto.
type SignupError = AuthFormError & { code: string | null };

// O que está em curso: o cadastro por e-mail e senha ou o provedor clicado. Só um por vez.
type Pending = "email" | SocialProvider | null;

// Um erro por vez, então um id fixo serve ao erro do campo e ao bloco (`aria-describedby` do campo).
const ERROR_ID = "signup-error";
const PASSWORD_HINT = "Pelo menos 8 caracteres.";

function signupError(code: string | null | undefined): SignupError {
  return { ...authFormError(code), code: code ?? null };
}

// Devolve só o conteúdo do cartão (o formulário e o bloco "OU" dos provedores, como irmãos): a página
// põe tudo dentro do `AuthCard`, que dá o espaço de 22px entre eles e o rodapé.
export function InviteSignup({
  token,
  providers,
  defaultName,
  initialErrorCode,
}: InviteSignupProps) {
  const router = useRouter();
  // Estado controlado: o React 19 limpa formulários não controlados depois
  // de um submit e a pessoa perderia o que digitou quando o servidor recusa.
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState<Pending>(null);
  const [error, setError] = useState<SignupError | null>(
    initialErrorCode ? signupError(initialErrorCode) : null,
  );

  // Revalida o convite e grava o cookie antes de qualquer cadastro.
  async function arm(): Promise<boolean> {
    const armed = await armInvite(token);
    if (!armed.ok) {
      setError({ message: armed.message, field: null, code: null });
      return false;
    }
    return true;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending("email");
    setError(null);
    try {
      if (!(await arm())) {
        setPending(null);
        return;
      }
      const { error: signUpError } = await authClient.signUp.email({
        name,
        email,
        password,
      });
      if (signUpError) {
        setError(signupError(errorCodeOf(signUpError)));
        setPending(null);
        return;
      }
      // Sucesso: o botão fica travado até a navegação terminar.
      router.push("/bem-vindo");
    } catch {
      setError(signupError(null));
      setPending(null);
    }
  }

  async function handleSocial(provider: SocialProvider) {
    if (pending) return;
    setPending(provider);
    setError(null);
    try {
      if (!(await arm())) {
        setPending(null);
        return;
      }
      const { error: socialError } = await authClient.signIn.social({
        provider,
        requestSignUp: true,
        callbackURL: "/",
        newUserCallbackURL: "/bem-vindo",
        errorCallbackURL: `/convite/${token}`,
      });
      if (socialError) {
        setError(signupError(errorCodeOf(socialError)));
        setPending(null);
      }
      // Sem erro, o navegador está indo para o provedor: mantém travado.
    } catch {
      setError(signupError(null));
      setPending(null);
    }
  }

  // Quem já tem conta precisa de uma saída, não de um beco sem saída.
  const showSignInLink =
    error?.code === "USER_ALREADY_EXISTS" ||
    error?.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL";

  const emailError = error?.field === "email" ? error : null;
  const passwordError = error?.field === "password" ? error : null;
  const blockError = error && error.field === null ? error : null;

  return (
    <>
      <form onSubmit={handleSubmit} className="flex flex-col gap-[18px]">
        <AuthField
          label="Nome"
          name="name"
          type="text"
          autoComplete="name"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
        />

        <div className="flex flex-col gap-2">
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
          {showSignInLink && (
            <Link
              href="/entrar"
              className={authButtonClass("alt", "h-12 gap-2")}
            >
              <LogIn aria-hidden="true" className="size-[17px]" />
              Entrar
            </Link>
          )}
        </div>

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

        {blockError && (
          <AuthErrorBlock id={ERROR_ID}>{blockError.message}</AuthErrorBlock>
        )}

        <AuthButton
          type="submit"
          pending={pending === "email"}
          blocked={pending !== null && pending !== "email"}
        >
          {pending === "email" ? "Criando conta…" : "Criar conta"}
        </AuthButton>
      </form>

      <SocialButtons
        providers={providers}
        onSelect={handleSocial}
        disabled={pending !== null}
        pendingProvider={pending === "email" ? null : pending}
      />
    </>
  );
}
