import { Suspense } from "react";

import { PublicHeader } from "@/components/app-shell/PublicHeader";
import { VisualTweaksGate } from "@/components/visual/VisualTweaksGate";

// Casco das telas de foco, fora do shell (sem sidebar): hoje só a de Configurar perfil, do primeiro
// acesso. O cabeçalho simples (a marca e o tema) em cima, de altura fixa, e UM `<main>` rolável com o
// resto da janela: o rodapé fixo da tela é `sticky bottom-0` dentro dele e a prévia `sticky top-0`. Por
// isso nenhum ancestral entre o `<main>` e a tela pode ter `overflow` próprio.
//
// Sem sessão aqui: cada página chama `requireUser` (guardado por `appPagesAuth.test.ts`). O
// VisualTweaksGate (o painel de Tweaks do app visual) fica montado como no layout de (app), para o painel
// não sumir nesta tela; fora do ambiente visual devolve `null` sem ler a sessão.
export default function FocusLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-svh flex-col bg-background text-foreground">
      <PublicHeader />
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {children}
      </main>
      <Suspense fallback={null}>
        <VisualTweaksGate />
      </Suspense>
    </div>
  );
}
