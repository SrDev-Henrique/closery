"use client";

import type { ReactNode } from "react";

import { AuthSeparator } from "@/components/auth/AuthCard";
import { AuthButton } from "@/components/auth/AuthFields";
import type { SocialProvider } from "@/lib/auth/env";
import { FACEBOOK_LOGO, GOOGLE_LOGO } from "./providerLogos";

const LABELS: Record<SocialProvider, string> = {
  google: "Continuar com Google",
  facebook: "Continuar com Facebook",
};

const LOGOS: Record<
  SocialProvider,
  readonly { readonly fill: string; readonly d: string }[]
> = {
  google: GOOGLE_LOGO,
  facebook: FACEBOOK_LOGO,
};

// O logo colorido do provedor (18px, decorativo: o texto do botão é o nome). `data-provider` marca que o
// logo está ali (o botão em curso o troca pelo spinner).
function ProviderLogo({ provider }: { provider: SocialProvider }) {
  return (
    <svg
      data-provider={provider}
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      {LOGOS[provider].map((shape) => (
        <path key={shape.fill} fill={shape.fill} d={shape.d} />
      ))}
    </svg>
  );
}

type SocialButtonsProps = {
  providers: readonly SocialProvider[];
  onSelect: (provider: SocialProvider) => void;
  /** Há uma ação em curso (de qualquer jeito de entrar): os botões ficam `aria-disabled` (o foco fica) e
   *  ignoram o clique. */
  disabled: boolean;
  /** O provedor cujo redirecionamento está em curso: o spinner toma o lugar do logo dele; os outros ficam
   *  apagados (`opacity-50`). Sem ele, `disabled` apaga todos. */
  pendingProvider?: SocialProvider | null;
  /** Outros jeitos de entrar que vêm ANTES dos provedores, no mesmo grupo (a passkey de Entrar). */
  children?: ReactNode;
};

/** O bloco "OU" + jeitos alternativos de entrar: o separador e, em coluna de gap 8, os `children` (a passkey)
 *  seguidos dos provedores habilitados, na ordem recebida. Sem provedores e sem `children`, não renderiza
 *  nada (o separador some junto). */
export function SocialButtons({
  providers,
  onSelect,
  disabled,
  pendingProvider = null,
  children,
}: SocialButtonsProps) {
  if (providers.length === 0 && !children) return null;

  return (
    <div className="flex flex-col gap-[22px]">
      <AuthSeparator />
      <div className="flex flex-col gap-2">
        {children}
        {providers.map((provider) => {
          const pending = disabled && pendingProvider === provider;
          return (
            <AuthButton
              key={provider}
              type="button"
              tone="alt"
              icon={<ProviderLogo provider={provider} />}
              pending={pending}
              blocked={disabled && !pending}
              onClick={() => onSelect(provider)}
            >
              {LABELS[provider]}
            </AuthButton>
          );
        })}
      </div>
    </div>
  );
}
