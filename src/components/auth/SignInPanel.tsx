"use client";

import { KeyRound, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { AuthCard, AuthCardFooter, AuthNote } from "@/components/auth/AuthCard";
import {
  AuthButton,
  AuthErrorBlock,
  AuthField,
  PasswordField,
} from "@/components/auth/AuthFields";
import { DemoNote, DemoSwitchPrompt } from "@/components/auth/DemoNote";
import { PrivacyLink } from "@/components/privacy/PrivacyLink";
import type { AdminResult } from "@/features/admin/result";
import {
  DEMO_FORGOT_NOTE,
  DEMO_SIGNIN_NOTE,
  DEMO_SWITCH_TO_SIGNUP_LABEL,
  DEMO_SWITCH_TO_SIGNUP_PROMPT,
  DEMO_VISITOR_BUSY_LABEL,
  DEMO_VISITOR_LABEL,
} from "@/features/demo/copy";
import { authClient } from "@/lib/auth/client";
import type { SocialProvider } from "@/lib/auth/env";
import {
  type AuthFormError,
  authFormError,
  errorCodeOf,
} from "./authFormError";
import { passkeyErrorCode } from "./passkeyErrorCode";
import { SocialButtons } from "./SocialButtons";

// O que a demonstração pública acrescenta ao cartão (só `DemoAuthPanel` o passa, e só com `CLOSERY_DEMO=1`): o
// "Entrar como visitante", a troca para "Criar conta" e o foco no e-mail de quem volta do cadastro. Sem ele o
// cartão é o de sempre. O painel não importa a Server Action: `DemoAuthPanel` a injeta em `onVisitor`.
export type DemoSignIn = {
  onVisitor: () => Promise<AdminResult<{ destination: string }>>;
  onCreateAccount: () => void;
  /** Quem chegou aqui de "Já tem conta?" cai no campo de e-mail (a carga da página nunca move o foco). */
  focusEmail?: boolean;
};

type SignInPanelProps = {
  providers: readonly SocialProvider[];
  initialErrorCode: string | null;
  demo?: DemoSignIn;
};

// Qual jeito de entrar está em curso (um só por vez): o botão dele mostra o spinner e os outros ficam
// apagados e ignoram o clique.
type Method = "email" | "passkey" | "visitor" | SocialProvider;

// O id da mensagem de erro, fixo (a tela só tem um): o e-mail o aponta em `aria-describedby`, tanto no erro
// do campo quanto no erro em bloco.
const ERROR_ID = "signin-error";

export function SignInPanel({
  providers,
  initialErrorCode,
  demo,
}: SignInPanelProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState<Method | null>(null);
  const [error, setError] = useState<AuthFormError | null>(
    initialErrorCode ? authFormError(initialErrorCode) : null,
  );
  const emailRef = useRef<HTMLInputElement>(null);
  // Só quem voltou de "Criar conta" (a pessoa acabou de pedir a troca): a carga da página nunca move o foco.
  const focusEmail = demo?.focusEmail === true;
  useEffect(() => {
    if (focusEmail) emailRef.current?.focus();
  }, [focusEmail]);

  // Autofill condicional: o navegador oferece as passkeys no campo de e-mail.
  // Só roda onde existe WebAuthn com mediação condicional (nunca no SSR nem no
  // ambiente de teste); cancelar ou falhar aqui é normal e fica em silêncio.
  useEffect(() => {
    let active = true;
    async function startAutofill() {
      try {
        const available =
          await globalThis.PublicKeyCredential?.isConditionalMediationAvailable?.();
        if (!available || !active) return;
        const result = await authClient.signIn.passkey({ autoFill: true });
        if (active && result?.data) {
          router.push("/");
          router.refresh();
        }
      } catch {
        // Sem suporte ou ceremony abortada: o login por e-mail segue disponível.
      }
    }
    void startAutofill();
    return () => {
      active = false;
    };
  }, [router]);

  function finishSignIn() {
    router.push("/");
    router.refresh();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending("email");
    setError(null);
    try {
      const { error: signInError } = await authClient.signIn.email({
        email,
        password,
      });
      if (signInError) {
        setError(authFormError(errorCodeOf(signInError)));
        setPending(null);
        return;
      }
      finishSignIn();
    } catch {
      setError(authFormError(null));
      setPending(null);
    }
  }

  async function handlePasskey() {
    if (pending) return;
    setPending("passkey");
    setError(null);
    try {
      const { error: passkeyError } = await authClient.signIn.passkey();
      if (passkeyError) {
        setError(
          authFormError(
            passkeyErrorCode(errorCodeOf(passkeyError), "authenticate"),
          ),
        );
        setPending(null);
        return;
      }
      finishSignIn();
    } catch {
      setError(authFormError(null));
      setPending(null);
    }
  }

  async function handleVisitor() {
    if (pending || !demo) return;
    setPending("visitor");
    setError(null);
    try {
      const result = await demo.onVisitor();
      if (!result.ok) {
        setError({ message: result.message, field: null });
        setPending(null);
        return;
      }
      router.push(result.destination);
      router.refresh();
    } catch {
      setError(authFormError(null));
      setPending(null);
    }
  }

  async function handleSocial(provider: SocialProvider) {
    if (pending) return;
    setPending(provider);
    setError(null);
    try {
      const { error: socialError } = await authClient.signIn.social({
        provider,
        requestSignUp: false,
        callbackURL: "/",
        errorCallbackURL: "/entrar",
      });
      if (socialError) {
        setError(authFormError(errorCodeOf(socialError)));
        setPending(null);
      }
      // Sem erro, o navegador está indo para o provedor: mantém travado.
    } catch {
      setError(authFormError(null));
      setPending(null);
    }
  }

  // Só `INVALID_EMAIL` é erro do campo (abaixo do e-mail, com o anel de erro); o resto vai em bloco entre a
  // senha e o botão. Nos dois casos o e-mail aponta a mensagem em `aria-describedby`.
  const emailError = error?.field === "email";
  const blockError = error && !emailError ? error : null;
  const busy = pending !== null;
  const pendingProvider =
    pending !== null &&
    pending !== "email" &&
    pending !== "passkey" &&
    pending !== "visitor"
      ? pending
      : null;

  return (
    <AuthCard label="Entrar">
      {demo ? <DemoNote>{DEMO_SIGNIN_NOTE}</DemoNote> : null}
      <form onSubmit={handleSubmit} className="flex flex-col gap-[18px]">
        <AuthField
          label="E-mail"
          name="email"
          type="email"
          autoComplete="username webauthn"
          ref={emailRef}
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={emailError ? error?.message : undefined}
          errorId={ERROR_ID}
          aria-describedby={blockError ? ERROR_ID : undefined}
        />

        <PasswordField
          label="Senha"
          name="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />

        {blockError ? (
          <AuthErrorBlock id={ERROR_ID}>{blockError.message}</AuthErrorBlock>
        ) : null}

        <AuthButton
          type="submit"
          pending={pending === "email"}
          blocked={busy && pending !== "email"}
        >
          {pending === "email" ? "Entrando…" : "Entrar"}
        </AuthButton>
      </form>

      <SocialButtons
        providers={providers}
        onSelect={handleSocial}
        disabled={busy}
        pendingProvider={pendingProvider}
      >
        {demo ? (
          <AuthButton
            type="button"
            tone="alt"
            icon={<UserRound aria-hidden="true" />}
            pending={pending === "visitor"}
            blocked={busy && pending !== "visitor"}
            onClick={handleVisitor}
          >
            {pending === "visitor"
              ? DEMO_VISITOR_BUSY_LABEL
              : DEMO_VISITOR_LABEL}
          </AuthButton>
        ) : null}
        <AuthButton
          type="button"
          tone="alt"
          icon={<KeyRound aria-hidden="true" />}
          pending={pending === "passkey"}
          blocked={busy && pending !== "passkey"}
          onClick={handlePasskey}
        >
          Entrar com passkey
        </AuthButton>
      </SocialButtons>

      <AuthCardFooter>
        <AuthNote>
          {demo
            ? DEMO_FORGOT_NOTE
            : "Esqueceu a senha? Peça ao administrador um link para criar outra."}
        </AuthNote>
        {demo ? (
          <DemoSwitchPrompt
            prompt={DEMO_SWITCH_TO_SIGNUP_PROMPT}
            label={DEMO_SWITCH_TO_SIGNUP_LABEL}
            onClick={() => {
              if (!busy) demo.onCreateAccount();
            }}
          />
        ) : null}
        <PrivacyLink className="inline-flex min-h-11 items-center text-[14.5px]" />
      </AuthCardFooter>
    </AuthCard>
  );
}
