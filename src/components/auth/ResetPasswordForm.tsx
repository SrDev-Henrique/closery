"use client";

import { cn } from "cn";
import { Check, Unlink } from "lucide-react";
import Link from "next/link";
import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useId,
  useState,
} from "react";

import { AuthCard, AuthCardFooter, AuthNote } from "@/components/auth/AuthCard";
import { AuthColumns, AuthSingleColumn } from "@/components/auth/AuthColumns";
import {
  AuthButton,
  AuthErrorBlock,
  PasswordField,
} from "@/components/auth/AuthFields";
import { AuthHero } from "@/components/auth/AuthHero";
import { authButtonClass } from "@/components/auth/authButton";
import { authClient } from "@/lib/auth/client";
import { authFormError, errorCodeOf } from "./authFormError";

const TOKEN_FRAGMENT = /^#token=([A-Za-z0-9_-]{16,256})$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

// O token vem no fragmento (#token=...): o navegador nunca o envia ao servidor,
// então ele não entra em log da Vercel nem no Referer. Lido uma vez e apagado
// da barra de endereço (history.replaceState) para não ficar no histórico.
export function takeTokenFromLocation(
  location: Pick<Location, "hash" | "pathname" | "search">,
  history: Pick<History, "replaceState">,
): string | null {
  const match = TOKEN_FRAGMENT.exec(location.hash);
  if (!match?.[1]) return null;
  history.replaceState(null, "", `${location.pathname}${location.search}`);
  return match[1];
}

type Phase = "reading" | "ready" | "missing" | "done";

// `field`: o erro é da senha (curta ou longa demais) e aparece sob o campo; o resto (link vencido, muitas
// tentativas, falha) aparece em bloco, entre o campo e o botão.
type ResetError = { message: string; field: boolean };

// A regra dos 8 caracteres logo abaixo do campo: a bolinha enche e o texto confirma quando a senha
// chega ao mínimo. É o apoio do campo (`aria-describedby`): quem usa leitor de tela ouve o estado ao
// focar o campo.
function PasswordRule({ length }: { length: number }) {
  const ok = length >= MIN_PASSWORD_LENGTH;
  return (
    <span
      className={cn(
        "flex items-center gap-2 transition-colors duration-200 motion-reduce:transition-none",
        ok ? "text-success-foreground" : "text-muted-foreground",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "grid size-[18px] shrink-0 place-items-center rounded-full transition-colors duration-200 motion-reduce:transition-none",
          ok ? "bg-success text-success-foreground" : "bg-accent",
        )}
      >
        {ok ? <Check strokeWidth={3.4} className="size-[11px]" /> : null}
      </span>
      <span className="min-w-0 flex-1">
        {ok
          ? `${MIN_PASSWORD_LENGTH} caracteres ou mais`
          : `${length} de ${MIN_PASSWORD_LENGTH} caracteres`}
      </span>
    </span>
  );
}

// "Lendo o link": a forma do formulário (rótulo, campo, linha da regra e botão) em `accent`, pulsando
// enquanto o token é lido do fragmento. Decorativo: a região do cartão carrega o `aria-busy`.
function ResetSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex animate-pulse flex-col gap-[18px] [animation-duration:1.4s] motion-reduce:animate-none"
    >
      <span className="block h-3.5 w-24 rounded-full bg-accent" />
      <span className="block h-[52px] rounded-2xl bg-accent" />
      <span className="block h-3.5 w-[150px] rounded-full bg-accent" />
      <span className="mt-1 block h-[54px] rounded-full bg-accent" />
    </div>
  );
}

// Os dois estados sem formulário (link incompleto e senha alterada): coluna única de 720px com o ícone
// em um tile inclinado, o título, o texto e a ação.
function ResetStatus({
  tone,
  icon,
  title,
  lead,
  children,
}: {
  tone: "warning" | "success";
  icon: ReactNode;
  title: string;
  lead: string;
  children: ReactNode;
}) {
  return (
    <AuthSingleColumn className="max-w-[720px] gap-[22px]">
      <span
        aria-hidden="true"
        className={cn(
          "grid size-16 -rotate-4 place-items-center rounded-[22px]",
          tone === "success"
            ? "bg-success text-success-foreground"
            : "bg-warning text-warning-foreground",
        )}
      >
        {icon}
      </span>
      <AuthHero
        title={title}
        lead={lead}
        className="gap-4"
        leadClassName="max-w-[520px]"
      />
      {children}
    </AuthSingleColumn>
  );
}

export function ResetPasswordForm() {
  const uid = useId();
  const [phase, setPhase] = useState<Phase>("reading");
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ResetError | null>(null);

  // Só no cliente e só depois de montar: o fragmento não existe no servidor.
  // Em StrictMode o efeito roda duas vezes; a segunda não acha mais o
  // fragmento (já apagado) e por isso nunca zera o token lido na primeira.
  useEffect(() => {
    const found = takeTokenFromLocation(window.location, window.history);
    if (found) {
      setToken(found);
      setPhase("ready");
    } else {
      setPhase((current) => (current === "reading" ? "missing" : current));
    }
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !token) return;
    setPending(true);
    setError(null);
    try {
      const { error: resetError } = await authClient.resetPassword({
        newPassword: password,
        token,
      });
      if (resetError) {
        const { message, field } = authFormError(errorCodeOf(resetError));
        setError({ message, field: field === "password" });
        setPending(false);
        return;
      }
      setPassword("");
      setPhase("done");
    } catch {
      setError({ message: authFormError(null).message, field: false });
      setPending(false);
    }
  }

  if (phase === "missing") {
    return (
      <ResetStatus
        tone="warning"
        icon={
          <Unlink aria-hidden="true" strokeWidth={2.2} className="size-7" />
        }
        title="Link incompleto"
        lead="Abra o link de redefinição completo, do jeito que o administrador enviou. Se ele não funcionar, peça outro."
      >
        <Link
          href="/entrar"
          className={authButtonClass(
            "surface",
            "self-start max-[760px]:w-full",
          )}
        >
          Ir para a entrada
        </Link>
      </ResetStatus>
    );
  }

  if (phase === "done") {
    return (
      <ResetStatus
        tone="success"
        icon={<Check aria-hidden="true" strokeWidth={2.4} className="size-7" />}
        title="Senha alterada"
        lead="Por segurança, todos os acessos abertos foram encerrados. Entre com a senha nova."
      >
        <Link
          href="/entrar"
          className={authButtonClass(
            "primary",
            "self-start max-[760px]:w-full",
          )}
        >
          Entrar
        </Link>
      </ResetStatus>
    );
  }

  const reading = phase === "reading";
  const errorId = `${uid}-error`;
  const fieldError = error?.field ? error.message : undefined;
  const blockError = error && !error.field ? error.message : undefined;

  return (
    <AuthColumns>
      <AuthHero
        title="Criar uma senha nova"
        lead="Use pelo menos 8 caracteres."
      />
      {/* Nomeada "Redefinir senha" e não "Senha nova": o rótulo do campo já é "Senha nova", e dois
          elementos com o mesmo nome confundem o leitor de tela e quem busca o campo por rótulo. */}
      <AuthCard label="Redefinir senha" aria-busy={reading}>
        {reading ? (
          <ResetSkeleton />
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-[18px]">
            <PasswordField
              id={`${uid}-password`}
              label="Senha nova"
              name="password"
              autoComplete="new-password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              maxLength={MAX_PASSWORD_LENGTH}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                // O erro de tamanho some assim que a pessoa mexe na senha.
                if (error?.field) setError(null);
              }}
              hint={<PasswordRule length={password.length} />}
              error={fieldError}
              errorId={errorId}
              // O erro em bloco fica fora do campo; o campo o aponta, como na Entrar.
              aria-describedby={blockError ? errorId : undefined}
            />
            {blockError ? (
              <AuthErrorBlock id={errorId}>{blockError}</AuthErrorBlock>
            ) : null}
            <AuthButton type="submit" pending={pending}>
              {pending ? "Trocando…" : "Trocar a senha"}
            </AuthButton>
          </form>
        )}
        <AuthCardFooter>
          <AuthNote>
            Ao trocar a senha, todos os acessos abertos são encerrados.
          </AuthNote>
        </AuthCardFooter>
      </AuthCard>
    </AuthColumns>
  );
}
