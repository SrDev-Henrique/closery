// Os estados da tela "Configurar perfil" (`/perfil/configurar`), para o painel de Tweaks do app visual: o primeiro
// acesso da Ana, com o perfil por concluir. Rodam depois do `resetVariable`, que já devolveu as quatro pessoas ao
// perfil concluído, com o papel, o setor e a combinação de avatar do mundo base (`restoreVisualProfiles`): nenhum
// estado daqui deixa nada para o próximo, e `completo` não precisa fazer nada.
//
// A Ana é a única pessoa que o painel enxerga. Para ver o perfil de um operador, ela vira operadora do setor do
// estado (o chip "Operador · ULD" e a nota do operador); a de administradora é o papel dela. O rascunho do editor
// ("Criando avatar") nasce no navegador, pelo clique em "Criar avatar": nenhum estado de banco o pode antecipar, então
// `criando` reabre o perfil igual a `sem-avatar` e o clique é do próprio painel de quem olha.
import { eq } from "drizzle-orm";

import { user } from "@/db/schema/auth";
import { AVATAR_BG_PALETTE, faceKey, startingCombo } from "@/lib/avatarParts";

import { VISUAL_PEOPLE } from "../../vocabulary.mjs";
import { type SeedDb, sectorIdByName } from "../world";
import type { StateContext, StateSeeder } from "./index";

// Os colegas da Ana no mundo visual: os que `equipe-com-avatares` põe no mesmo rosto.
const COLLEAGUES = ["bruno", "carla", "diego"] as const;

/**
 * A Ana volta ao primeiro acesso: perfil por concluir e sem avatar (a equipe a veria só pelas iniciais). Operadora, ela
 * passa a ser do setor do estado; administradora, segue sem setor.
 */
async function reopenAnaProfile(
  db: SeedDb,
  ctx: StateContext,
  role: "operator" | "admin",
): Promise<void> {
  await db
    .update(user)
    .set({
      profileCompletedAt: null,
      avatarFace: null,
      avatarBg: null,
      ...(role === "operator"
        ? { role, sectorId: await sectorIdByName(db, ctx.sector) }
        : {}),
    })
    .where(eq(user.email, VISUAL_PEOPLE.ana.email));
}

export const PERFIL_STATES: Record<
  "sem-avatar" | "criando" | "admin" | "equipe-com-avatares" | "completo",
  StateSeeder
> = {
  // Operadora no primeiro acesso, sem avatar, com a equipe já com os avatares do mundo base: a tela abre no bloco
  // tracejado "Criar avatar" e a nota "Sem avatar, a equipe vê suas iniciais."
  "sem-avatar": async (db, ctx) => {
    await reopenAnaProfile(db, ctx, "operator");
  },
  // O mesmo banco de `sem-avatar`: o editor abre com o rascunho no clique em "Criar avatar" (a combinação sugerida, ou
  // uma sorteada se ela for de alguém), e o rascunho não vai para o banco.
  criando: async (db, ctx) => {
    await reopenAnaProfile(db, ctx, "operator");
  },
  // A administradora no primeiro acesso: perfil por concluir e sem avatar, sem setor, com as notas do administrador
  // ("Você é o primeiro administrador..."; a Ana é a conta mais antiga do mundo). A equipe segue como no mundo base.
  admin: async (db, ctx) => {
    await reopenAnaProfile(db, ctx, "admin");
  },
  // A equipe com o rosto que o "Criar avatar" sugere, cada um com um fundo: o rascunho da Ana abre nesse rosto, livre,
  // e a aba Fundo mostra três cores "EM USO". As combinações do mundo base saem dos três para não sobrar rosto igual.
  "equipe-com-avatares": async (db, ctx) => {
    await reopenAnaProfile(db, ctx, "operator");
    const suggested = startingCombo(() => 0, []);
    const backgrounds = AVATAR_BG_PALETTE.filter((bg) => bg !== suggested.bg);
    for (const [index, key] of COLLEAGUES.entries()) {
      const bg = backgrounds[index];
      if (!bg) throw new Error("perfil: faltam fundos livres para a equipe");
      await db
        .update(user)
        .set({ avatarFace: faceKey(suggested), avatarBg: bg })
        .where(eq(user.email, VISUAL_PEOPLE[key].email));
    }
  },
  // Volta ao normal: o `resetVariable` já devolveu o perfil concluído, o papel e o avatar da Ana e das outras. A tela
  // de perfil, com o perfil concluído, leva ao Início.
  completo: async () => undefined,
};
