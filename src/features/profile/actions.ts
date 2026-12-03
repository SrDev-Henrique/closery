"use server";

import { redirect } from "next/navigation";

import { type AdminResult, ok } from "@/features/admin/result";
import { runAction } from "@/features/admin/runAction";
import { requireUser } from "@/lib/auth/session";

import { saveProfile } from "./saveProfile";
import { saveProfileSchema } from "./schemas";

// Salva o perfil da própria pessoa (nome e avatar). O portão aceita o perfil por completar: é a
// action da tela de primeiro acesso. Quem é vem da sessão; a entrada nunca leva o id.
//
// Primeiro acesso (era a primeira vez que o perfil foi concluído): termina em `redirect("/")`, fora de
// qualquer try/catch (o redirect é uma exceção que o Next trata). Depois disso (edição na Conta):
// devolve `ok` e o `runAction` já revalidou o grupo (app). O mesmo `ok` chega à tela de primeiro acesso
// quando o perfil já tinha sido concluído em outra aba: o cliente (`ProfileSetup`, modo `setup`) leva ao
// Início com `router.replace("/")`, então esta função não precisa saber de que tela veio a chamada.
export async function saveProfileAction(input: unknown): Promise<AdminResult> {
  const actor = await requireUser({ allowIncompleteProfile: true });
  const result = await runAction({
    actor,
    schema: saveProfileSchema,
    input,
    revalidate: "/(app)",
    run: ({ db, now, actor: person, input: profile }) =>
      saveProfile(db, now, person, profile),
  });
  if (!result.ok) return result;
  if (result.firstTime) redirect("/");
  return ok();
}
