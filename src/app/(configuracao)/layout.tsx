import { Suspense } from "react";

import { VisualTweaksGate } from "@/components/visual/VisualTweaksGate";

// Casco da Configuração inicial (o onboarding do primeiro administrador), fora do shell: sem sidebar do app
// e sem o cabeçalho público. A tela tem o próprio cabeçalho, a barra lateral do stepper e o rodapé fixo, e o
// próprio `<main>` rolável, então o layout só entrega a altura da janela. Um grupo à parte do `(foco)`
// porque o casco é outro: o `(foco)` põe o cabeçalho público e um `<main>` que a tela de Configurar perfil
// divide com o rodapé dela, e aqui a barra lateral vai de cima a baixo.
//
// Sem sessão aqui: a página chama `requireAdmin` (guardado por `appPagesAuth.test.ts`). O VisualTweaksGate
// (o painel de Tweaks do app visual) fica montado como nos outros layouts, para o painel não sumir nesta
// tela; fora do ambiente visual devolve `null` sem ler a sessão.
export default function SetupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="h-svh bg-background text-foreground">
      {children}
      <Suspense fallback={null}>
        <VisualTweaksGate />
      </Suspense>
    </div>
  );
}
