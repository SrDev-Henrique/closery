// O registro dos estados visuais (spec §5.4), com o nome `<tela>:<estado>`. Cada branch de tela
// acrescenta `seed/states/<tela>.ts` e o registra aqui, no STATES.
import { VISUAL_PEOPLE, VISUAL_SECTORS } from "../../vocabulary.mjs";
import {
  DEFAULT_SECTOR,
  findSectorId,
  type PersonKey,
  resetVariable,
  restoreBaseSectors,
  type SeedDb,
  sectorIdByName,
  userIdByEmail,
} from "../world";
import {
  ADMINISTRACAO_STATES,
  DESTINOS_STATES,
  EQUIPE_STATES,
  ITENS_STATES,
  SETORES_STATES,
  TURNOS_STATES,
} from "./cadastros";
import { CONTA_STATES } from "./conta";
import { DASHBOARD_STATES } from "./dashboard";
import { GERAL_STATES } from "./geral";
import { INICIO_STATES } from "./inicio";
import { ONBOARDING_STATES } from "./onboarding";
import { PASSAGEM_DE_TURNO_STATES } from "./passagem-de-turno";
import { PASSAGENS_STATES } from "./passagens";
import { PERFIL_STATES } from "./perfil";
import { SOLICITACAO_DETALHE_STATES } from "./solicitacao-detalhe";
import { SOLICITACOES_STATES } from "./solicitacoes";

export type StateContext = { sector: string; now: Date };
// Os seeders de lista não devolvem nada; os de detalhe devolvem o id do que o par abre, e o `seedState` o grava no
// `state.json`: `handover` (resumo e correção da Passagem de turno) e `request` (a Solicitação completa), o `{handover}`
// e o `{request}` do caminho da tela.
// biome-ignore lint/suspicious/noConfusingVoidType: o seeder sem retorno e o que devolve o id são o mesmo tipo
type StateResult = void | { handover?: string; request?: string };
export type StateSeeder = (
  db: SeedDb,
  ctx: StateContext,
) => Promise<StateResult>;
export type StateFile = {
  state: string;
  sector: string;
  // Os ids de DEPOIS do estado. Só o `onboarding:vazio` apaga setores: nele `sectorId` é "" e `sectors` fica vazio, e o
  // caminho que precisar de `{setor}` falha com a mensagem do painel em vez de abrir um setor que não existe mais.
  sectorId: string;
  sectors: Record<string, string>;
  users: Record<PersonKey, string>;
  at: string;
  // Id da primeira solicitação semeada (estados de detalhe).
  request?: string;
  // Id da passagem que o estado de resumo ou de correção abre (a Passagem de turno).
  handover?: string;
};

function prefixed(
  screen: string,
  states: Record<string, StateSeeder>,
): Record<string, StateSeeder> {
  return Object.fromEntries(
    Object.entries(states).map(([name, seeder]) => [
      `${screen}:${name}`,
      seeder,
    ]),
  );
}

/** "inicio:admin" … "inicio:sem-turnos" e "geral:rico". */
export const STATES: Record<string, StateSeeder> = Object.freeze({
  ...prefixed("inicio", INICIO_STATES),
  ...prefixed("geral", GERAL_STATES),
  ...prefixed("passagens", PASSAGENS_STATES),
  ...prefixed("passagem-de-turno", PASSAGEM_DE_TURNO_STATES),
  ...prefixed("dashboard", DASHBOARD_STATES),
  ...prefixed("solicitacao-detalhe", SOLICITACAO_DETALHE_STATES),
  ...prefixed("solicitacoes", SOLICITACOES_STATES),
  ...prefixed("destinos", DESTINOS_STATES),
  ...prefixed("setores", SETORES_STATES),
  ...prefixed("turnos", TURNOS_STATES),
  ...prefixed("itens", ITENS_STATES),
  ...prefixed("equipe", EQUIPE_STATES),
  ...prefixed("administracao", ADMINISTRACAO_STATES),
  ...prefixed("conta", CONTA_STATES),
  ...prefixed("perfil", PERFIL_STATES),
  ...prefixed("onboarding", ONBOARDING_STATES),
});

/**
 * Zera a parte variável e monta o estado, numa transação. Confere antes de apagar qualquer coisa:
 * o nome do estado ("estado desconhecido: <nome>"), o setor e as quatro pessoas. Antes de procurar os setores, recria os
 * do mundo base que um `onboarding:vazio` apagou (`restoreBaseSectors`: só acrescenta, nunca apaga), para qualquer
 * estado, inclusive o `onboarding:concluido`, poder rodar depois dele. O arquivo devolvido traz os ids de depois do
 * estado: um setor recriado ganha id novo, e o `onboarding:vazio` não deixa nenhum.
 */
export async function seedState(
  db: SeedDb,
  name: string,
  options: { sector?: string; now?: Date } = {},
): Promise<StateFile> {
  const seeder = Object.hasOwn(STATES, name) ? STATES[name] : undefined;
  if (!seeder) throw new Error(`estado desconhecido: ${name}`);
  const sector = options.sector ?? DEFAULT_SECTOR;
  const now = options.now ?? new Date();

  await restoreBaseSectors(db);
  await sectorIdByName(db, sector);
  for (const { name: sectorName } of VISUAL_SECTORS) {
    await sectorIdByName(db, sectorName);
  }
  const users = {} as Record<PersonKey, string>;
  for (const key of Object.keys(VISUAL_PEOPLE) as PersonKey[]) {
    users[key] = await userIdByEmail(db, VISUAL_PEOPLE[key].email);
  }

  let produced: { handover?: string; request?: string } = {};
  await db.transaction(async (tx) => {
    await resetVariable(tx);
    const result = await seeder(tx, { sector, now });
    if (typeof result === "object") produced = result;
  });
  const sectors: Record<string, string> = {};
  for (const { name: sectorName } of VISUAL_SECTORS) {
    const id = await findSectorId(db, sectorName);
    if (id) sectors[sectorName] = id;
  }
  const sectorId = (await findSectorId(db, sector)) ?? "";
  const firstRequest = await db.query.request.findFirst({
    orderBy: (r, { asc }) => [asc(r.createdAt), asc(r.id)],
  });
  return {
    state: name,
    sector,
    sectorId,
    sectors,
    users,
    at: now.toISOString(),
    request: firstRequest?.id,
    ...produced,
  };
}
