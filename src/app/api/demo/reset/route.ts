import { connection } from "next/server";

import { db } from "@/db";
import { CRON_SECRET_ENV } from "@/features/demo/constants";
import { bearerMatches, hasUsableSecret } from "@/features/demo/cronAuth";
import { isDemoMode } from "@/features/demo/demoMode";
import { resetDemoWorld } from "@/features/demo/world/reset";
import { logServerError } from "@/lib/logServerError";

const NO_STORE = { "Cache-Control": "private, no-store" };

function empty(status: number): Response {
  return new Response(null, { status, headers: NO_STORE });
}

// O reset diário da demonstração (o cron da Vercel chama por GET: `vercel.json`). Fora do modo demo a rota NÃO
// EXISTE: 404 de corpo vazio, igual para quem tem o segredo e quem não tem, antes de ler qualquer outra coisa
// (o cron também está no deploy de produção). Na demo exige `Authorization: Bearer <CRON_SECRET>`; sem segredo
// configurado recusa sempre (503), nunca aceita `Bearer ` vazio.
//
// `connection()` vem ANTES de tudo: com Cache Components um GET que só lê `process.env` seria PRÉ-RENDERIZADO no
// build, e o 404 (ou o 401) ficaria congelado nele, com a variável do build. Aqui a resposta é sempre de
// requisição. A resposta de sucesso é só `{ ok: true }`: nada do mundo, do banco ou do erro sai daqui.
export async function GET(request: Request): Promise<Response> {
  await connection();
  if (!isDemoMode()) return empty(404);

  const secret = process.env[CRON_SECRET_ENV];
  if (!hasUsableSecret(secret)) return empty(503);
  if (!bearerMatches(request.headers.get("authorization"), secret)) {
    return empty(401);
  }

  try {
    await resetDemoWorld(db, new Date());
    return Response.json({ ok: true }, { headers: NO_STORE });
  } catch (error) {
    logServerError(error, "demo-reset");
    return empty(500);
  }
}
