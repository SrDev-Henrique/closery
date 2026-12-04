"use client";

import { useState } from "react";

import { DemoSignUp } from "@/components/auth/DemoSignUp";
import { SignInPanel } from "@/components/auth/SignInPanel";
import { signInAsVisitorAction } from "@/features/demo/visitorLogin";
import type { SocialProvider } from "@/lib/auth/env";

type DemoAuthPanelProps = {
  providers: readonly SocialProvider[];
  initialErrorCode: string | null;
};

// O cartão da página de entrada na demonstração pública (`CLOSERY_DEMO=1`): "Entrar" (o de sempre, com o "Entrar
// como visitante") e "Criar conta" (cadastro aberto) trocam de lugar no próprio cartão, sem sair da página e sem
// animação: a pessoa pede a troca por um botão do rodapé, e o foco vai ao primeiro campo do cartão novo. Quem
// injeta a Server Action de visitante é este componente, para o `SignInPanel` (o de produção) não a importar.
export function DemoAuthPanel({
  providers,
  initialErrorCode,
}: DemoAuthPanelProps) {
  const [view, setView] = useState<"signin" | "signup">("signin");
  // Sobe depois da primeira troca: a carga da página nunca move o foco, mas quem voltou de "Criar conta" cai no e-mail.
  const [switched, setSwitched] = useState(false);

  if (view === "signup") {
    return (
      <DemoSignUp
        onSignIn={() => {
          setSwitched(true);
          setView("signin");
        }}
      />
    );
  }

  return (
    <SignInPanel
      providers={providers}
      initialErrorCode={initialErrorCode}
      demo={{
        onVisitor: signInAsVisitorAction,
        onCreateAccount: () => setView("signup"),
        focusEmail: switched,
      }}
    />
  );
}
