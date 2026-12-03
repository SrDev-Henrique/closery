"use server";

import { redirect } from "next/navigation";

import { type AdminResult, ok } from "@/features/admin/result";
import { runAction } from "@/features/admin/runAction";
import { requireUser } from "@/lib/auth/session";

import { saveAvatar } from "./saveAvatar";
import { saveProfile } from "./saveProfile";
import { saveAvatarSchema, saveProfileSchema } from "./schemas";

// Salva o perfil da própria pessoa (nome e avatar). O portão aceita o perfil por completar: é a
// action da tela de primeiro acesso. Quem é vem da sessão; a entrada nunca leva o id.
//
// Primeiro acesso (era a primeira vez que o perfil foi concluído): termina em `redirect("/")`, fora de
// qualquer try/catch (o redirect é uma exceção que o Next trata). Se o perfil já tinha sido concluído em
// outra aba, devolve `ok` e o `runAction` já revalidou o grupo (app): o cliente (`ProfileSetup`) leva ao
// Início com `router.replace("/")`, então esta função não precisa saber de que tela veio a chamada. Depois
// do primeiro acesso o perfil não se edita por aqui: só o avatar muda, em Conta (`saveAvatarAction`).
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

// Salva só o avatar da própria pessoa (o diálogo de "Editar avatar" da Conta): sem nome, sem tocar no
// perfil concluído. O portão é o completo (`requireUser()`): quem ainda não concluiu o primeiro acesso é
// levado a `/perfil/configurar`, não edita o avatar por aqui. Quem é vem da sessão; a entrada nunca leva o
// id. Revalida o grupo (app) em `ok`, e é isso que troca o avatar do "Seu perfil" e o da sidebar sem
// recarregar (o `?v=` da imagem muda com a combinação).
export async function saveAvatarAction(input: unknown): Promise<AdminResult> {
  const actor = await requireUser();
  return runAction({
    actor,
    schema: saveAvatarSchema,
    input,
    revalidate: "/(app)",
    run: ({ db, actor: person, input: choice }) =>
      saveAvatar(db, person, choice),
  });
}
