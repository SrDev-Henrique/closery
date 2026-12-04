import "server-only";

import { connection } from "next/server";

import { isDemoMode } from "./demoMode";

// "O modo demo está ligado NESTA requisição?", para Server Component. Com Cache Components a leitura de
// `process.env` durante o pré-renderizar fica congelada no build, e o mesmo build serve a produção e a demo:
// `connection()` primeiro tira o componente do pré-renderizar, e só então a variável é lida (a de agora, não a
// do build). Chame sempre dentro de <Suspense>: o casco estático da página (o título, o texto de hoje) sai na
// hora e só o que depende da demo espera.
export async function isDemoRequest(): Promise<boolean> {
  await connection();
  return isDemoMode();
}
