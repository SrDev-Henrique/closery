import type { ReactNode } from "react";

import { isDemoRequest } from "@/features/demo/demoRequest";

// Escolhe o que mostrar pelo modo demo, lido na requisição (`isDemoRequest`). Servidor, assíncrono: sempre
// dentro de <Suspense>, que mostra o `otherwise` (o texto de produção) enquanto a variável é lida, para o casco
// estático da página ficar como sempre foi e só a demo trocar o conteúdo. Sem `CLOSERY_DEMO=1` devolve `otherwise`.
export async function DemoSwitch({
  demo,
  otherwise,
}: {
  demo: ReactNode;
  otherwise: ReactNode;
}) {
  return (await isDemoRequest()) ? demo : otherwise;
}
