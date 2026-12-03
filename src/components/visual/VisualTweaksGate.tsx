import { VisualTweaks } from "@/components/visual/VisualTweaks";
import { getAuthz } from "@/lib/auth/session";
import { visualTweaksConfig, visualTweaksEnvConfig } from "@/lib/visualTweaks";

// O portão do painel de Tweaks (só no app visual). Vive atrás de <Suspense> no layout do app, como o
// AuthedSidebar: com o ambiente certo ele lê a sessão (dado de requisição) e fica de fora do shell
// estático. A ordem importa: o AMBIENTE vem antes da sessão, então em produção e no dev com o Neon a
// função devolve `null` sem tocar em `headers()` e a página não vira dinâmica por causa dele. As
// variáveis são lidas a cada render do servidor (nada de NEXT_PUBLIC_*): o app visual é construído e
// iniciado com o mesmo `scripts/visual/env.sh`. Ao painel descem só a URL do processo local e o token.
export async function VisualTweaksGate() {
  if (visualTweaksEnvConfig(process.env) === null) return null;

  const authz = await getAuthz();
  const config = visualTweaksConfig(process.env, authz?.email);
  if (config === null) return null;

  return <VisualTweaks url={config.url} token={config.token} />;
}
