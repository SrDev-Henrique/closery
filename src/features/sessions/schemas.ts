import { z } from "zod";

import { INVALID_INPUT_MESSAGE } from "@/features/admin/result";

// Sem `server-only`: o servidor valida o que a action recebe. A mensagem é a genérica do projeto: o
// texto padrão do Zod é inglês e nunca pode chegar à tela (a entrada inválida só vem de requisição montada
// à mão, porque a tela sempre manda o id de uma linha da lista).
//
// O `sessionId` é o id da LINHA de `session` (nunca o token). Sem id da pessoa de propósito: quem é vem da
// sessão, e o domínio só procura a sessão entre as da própria pessoa.
export const SESSION_ID_MAX_LENGTH = 128;

export const revokeSessionSchema = z.object({
  sessionId: z
    .string({ error: INVALID_INPUT_MESSAGE })
    .trim()
    .min(1, { error: INVALID_INPUT_MESSAGE })
    .max(SESSION_ID_MAX_LENGTH, { error: INVALID_INPUT_MESSAGE }),
});

// "Encerrar as outras" não leva nada: a pessoa e a sessão atual vêm do servidor.
export const revokeOtherSessionsSchema = z.object({});
