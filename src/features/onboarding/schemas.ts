import { z } from "zod";

import { idSchema } from "@/features/admin/schemas";

import { SAME_SECTOR_MESSAGE } from "./messages";

// Os contratos das Server Actions que só existem na configuração inicial. Criar e editar reaproveitam os
// schemas de `src/features/admin/schemas.ts` (a mesma regra de nome, horário, unidade e cor do painel).

// Excluir setor, turno, item e destino: só o id do registro.
export const deleteByIdSchema = z.object({ id: idSchema });

// Copiar turnos ou itens de um setor para outro: o de origem e o de destino, e nunca o mesmo.
export const copyBetweenSectorsSchema = z
  .object({ fromSectorId: idSchema, toSectorId: idSchema })
  .refine((value) => value.fromSectorId !== value.toSectorId, {
    error: SAME_SECTOR_MESSAGE,
    path: ["fromSectorId"],
  });

// Concluir não recebe nada: quem conclui vem da sessão e o que vale vem do banco.
export const completeSetupSchema = z.object({});

export type DeleteByIdInput = z.infer<typeof deleteByIdSchema>;
export type CopyBetweenSectorsInput = z.infer<typeof copyBetweenSectorsSchema>;
