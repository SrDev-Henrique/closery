import { Info } from "lucide-react";

import { isDemoRequest } from "@/features/demo/demoRequest";
import { PRIVACY_DEMO_NOTICE } from "@/features/privacy/privacyContent";

// O aviso de topo da página de privacidade na demonstração pública: `info` (o amarelo do rascunho é de "precisa de
// atenção"; isto é um aviso de contexto), `role="note"`. Servidor, assíncrono: lê o modo demo na requisição
// (`isDemoRequest`) e, sem `CLOSERY_DEMO=1`, não devolve nada. Sempre dentro de <Suspense>: o casco estático da
// página não espera por ele.
export async function DemoPrivacyNotice() {
  if (!(await isDemoRequest())) return null;
  return (
    <div
      role="note"
      className="flex items-start gap-3 rounded-[22px] bg-info px-[18px] py-4 text-info-foreground"
    >
      <Info
        className="mt-px size-[18px] shrink-0"
        strokeWidth={2.2}
        aria-hidden
      />
      <span className="text-sm leading-[1.45]">{PRIVACY_DEMO_NOTICE}</span>
    </div>
  );
}
