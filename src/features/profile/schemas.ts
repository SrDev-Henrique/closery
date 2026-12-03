import { z } from "zod";

import { normalizeName } from "@/features/admin/names";
import {
  type AvatarCombo,
  faceKey,
  isValidCombo,
  type StoredAvatar,
} from "@/lib/avatarParts";

import {
  AVATAR_INVALID_MESSAGE,
  PROFILE_NAME_REQUIRED_MESSAGE,
  PROFILE_NAME_TOO_LONG_MESSAGE,
} from "./messages";

// Sem `server-only`: o mesmo schema dá o feedback no formulário e valida na action.

// Até 40 caracteres, como no handoff (o cadastro por convite aceita 60: quem chega com um nome maior
// encurta na tela de primeiro acesso).
export const PROFILE_NAME_MAX_LENGTH = 40;

// O nome que vai para o banco: NFC, espaços colapsados e aparados. Conta pontos de código, não unidades
// UTF-16: um emoji vale 1.
export const profileNameSchema = z
  .string({ error: PROFILE_NAME_REQUIRED_MESSAGE })
  .transform((raw, ctx) => {
    const name = normalizeName(raw);
    if (name === "") {
      ctx.addIssue({ code: "custom", message: PROFILE_NAME_REQUIRED_MESSAGE });
      return z.NEVER;
    }
    if ([...name].length > PROFILE_NAME_MAX_LENGTH) {
      ctx.addIssue({ code: "custom", message: PROFILE_NAME_TOO_LONG_MESSAGE });
      return z.NEVER;
    }
    return name;
  });

// A combinação do catálogo (todas as partes no intervalo e o fundo na paleta); sai já como o que o
// banco guarda: a chave do rosto e o fundo. Chaves a mais no objeto são descartadas.
export const avatarSchema = z
  .custom<AvatarCombo>(isValidCombo, { error: AVATAR_INVALID_MESSAGE })
  .transform((combo): StoredAvatar => ({ face: faceKey(combo), bg: combo.bg }));

// `avatar: null` = sem avatar (a equipe vê as iniciais). Ausente não vale: a tela sempre diz o que quer.
// Sem id da pessoa de propósito: só o próprio usuário edita o próprio perfil, e quem é vem da sessão.
export const saveProfileSchema = z.object({
  name: profileNameSchema,
  avatar: avatarSchema.nullable(),
});

export type SaveProfileInput = z.output<typeof saveProfileSchema>;

// A Conta edita só o avatar (o nome muda no primeiro acesso): sem `name`, então um nome de 41 a 60
// caracteres, que o `profileNameSchema` recusaria, não impede de salvar. Mesmo `avatarSchema`, mesma
// regra do `null` (sem avatar) e do ausente (não vale), e o mesmo cuidado de não levar o id da pessoa.
export const saveAvatarSchema = z.object({
  avatar: avatarSchema.nullable(),
});

export type SaveAvatarInput = z.output<typeof saveAvatarSchema>;
