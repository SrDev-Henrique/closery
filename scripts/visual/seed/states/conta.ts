// Os estados `vazio` e `cheio` da Conta (`/conta`), para o painel de Tweaks do app visual: a lista de passkeys da
// Ana, a única parte variável da tela. Rodam depois do `resetVariable`, que apaga todas as passkeys (o mundo base
// não tem nenhuma): nenhum estado daqui deixa nada para o próximo.
import { passkey } from "@/db/schema/auth";

import { TWEAKS_TEXTS, VISUAL_PEOPLE } from "../../vocabulary.mjs";
import { userIdByEmail } from "../world";
import type { StateSeeder } from "./index";

const DAY_MS = 24 * 60 * 60 * 1000;
// A distância entre as datas de criação: de ontem a vários meses atrás, em dias que não repetem o dia do mês.
const PASSKEY_STEP_DAYS = 17;

export const CONTA_STATES: Record<"vazio" | "cheio", StateSeeder> = {
  // Nenhuma passkey ("Nenhuma passkey ainda."): o reset já apagou todas. Nada a acrescentar.
  vazio: async () => undefined,
  // Nove passkeys da Ana: oito com nome de comprimentos bem diferentes (um que só cabe truncado) e uma sem nome
  // (o app mostra "Passkey"), criadas de 17 em 17 dias, dispositivos únicos e sincronizados alternados.
  cheio: async (db, ctx) => {
    const ana = await userIdByEmail(db, VISUAL_PEOPLE.ana.email);
    const names = [...TWEAKS_TEXTS.passkeys, null];
    await db.insert(passkey).values(
      names.map((name, index) => ({
        id: `visual-tweaks-passkey-${index + 1}`,
        name,
        publicKey: `visual-chave-publica-${index + 1}`,
        userId: ana,
        credentialID: `visual-credencial-${index + 1}`,
        counter: index,
        deviceType: index % 2 === 0 ? "singleDevice" : "multiDevice",
        backedUp: index % 2 === 1,
        transports: index % 3 === 0 ? "usb" : "internal",
        createdAt: new Date(
          ctx.now.getTime() - (index * PASSKEY_STEP_DAYS + 1) * DAY_MS,
        ),
      })),
    );
  },
};
