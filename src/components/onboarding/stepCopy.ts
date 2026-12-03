import { INVITE_TTL_MS } from "@/features/invites/inviteState";
import type { SetupSector } from "@/features/onboarding/snapshot";
import type { SetupStep } from "@/features/onboarding/validation";
import { joinNames, pluralize } from "@/lib/plural";

// Os textos de cada etapa da Configuração inicial (handoff do Onboarding). Arquivo puro: o stepper, o
// título da tela e o teste leem daqui, sem texto repetido.

/** A descrição curta da etapa atual, no stepper. */
export const STEP_DESCRIPTIONS: Readonly<Record<SetupStep, string>> = {
  setores: "Onde cada pessoa trabalha.",
  turnos: "Os horários de cada setor.",
  itens: "O que se conta na passagem.",
  destinos: "Para onde vão os pedidos de material.",
  revisao: "Confira tudo antes de convidar.",
  convites: "Chame a equipe para o Closery.",
};

/** O subtítulo da etapa, embaixo do título grande. */
export const STEP_SUBTITLES: Readonly<Record<SetupStep, string>> = {
  setores:
    "Onde cada pessoa trabalha. Turnos e itens são cadastrados por setor.",
  turnos: "Horários de cada setor. Um turno pode passar da meia-noite.",
  itens: "O que se conta na passagem de cada setor.",
  destinos:
    "Para onde os pedidos de material vão. Valem para todos os setores.",
  revisao:
    "Confira tudo antes de seguir para os convites. Dá para alterar ou excluir qualquer informação aqui.",
  convites:
    "Tudo está salvo. Crie um convite para cada pessoa, mande o link e conclua quando quiser.",
};

export const SIDEBAR_INTRO =
  "Cadastre a operação e convide a equipe. O Closery fica liberado para você quando concluir a configuração.";

export const SAVE_NOTE =
  "Seu progresso fica salvo. Dá para sair e continuar depois.";
export const SAVE_NOTE_INVITES =
  "Até você concluir, cada vez que entrar você volta para esta tela.";

export const STEPS_SHEET_TITLE = "Etapas da configuração";

export const REVIEW_PENDING_TITLE = "Falta pouco para continuar";

// O botão da Revisão não "salva": cada etapa já gravou direto. Só o "Concluir" libera o app.
export const REVIEW_CONFIRM_LABEL = "Confirmar e continuar";
export const REVIEW_CONFIRM_BUSY_LABEL = "Continuando…";

export const EMPTY_SECTORS =
  "Nenhum setor ainda. Comece pelo lugar onde a passagem de turno acontece, como ULD ou Carga.";
export const EMPTY_DESTINATIONS =
  "Nenhum destino ainda. Pense nos lugares que recebem os pedidos, como o almoxarifado.";
export const EMPTY_INVITES =
  "Nenhum convite ainda. Você também pode convidar depois, em Administração › Equipe.";

/** Por quantos dias o link do convite vale: sai da regra do servidor (`INVITE_TTL_MS`), nunca escrito à mão. */
export const INVITE_DAYS = Math.round(INVITE_TTL_MS / (24 * 60 * 60 * 1000));

export const INVITE_NOTE = `Cada link vale ${pluralize(INVITE_DAYS, "dia", "dias")} e funciona uma vez. Copie ou compartilhe para mandar a cada pessoa.`;

export const REQUIRED_MESSAGES = {
  sector: "Informe o nome do setor.",
  shift: "Informe o nome do turno.",
  shiftTimes: "Informe o início e o fim.",
  shiftSameTime: "O início e o fim precisam ser diferentes.",
  item: "Informe o nome do item.",
  destination: "Informe o nome do destino.",
  invitee: "Informe o nome de quem você está convidando.",
} as const;

/** "Já existe um turno com este nome em ULD." (o do setor e do destino não citam o setor). */
export function shiftNameTakenMessage(sectorName: string): string {
  return `Já existe um turno com este nome em ${sectorName}.`;
}

export function itemNameTakenMessage(sectorName: string): string {
  return `Já existe um item com este nome em ${sectorName}.`;
}

export function copiedMessage(count: number, kind: "turnos" | "itens"): string {
  if (count === 1)
    return `1 ${kind === "turnos" ? "turno copiado" : "item copiado"}.`;
  return `${count} ${kind} copiados.`;
}

/**
 * O texto do "Concluir a configuração?" (varia com a quantidade de convites criados). A frase do perfil só
 * entra quando o perfil de quem conclui está por completar: é para onde a conclusão leva (senão leva ao Início).
 * `uncopiedCount` é quantos convites pendentes ainda não tiveram o link copiado: o link só existe na tela da
 * criação, então depois de concluir esses só dá para cancelar e criar de novo (Administração › Equipe).
 */
export function completeDescription(
  inviteCount: number,
  profilePending: boolean,
  uncopiedCount: number,
): string {
  const next = profilePending ? " Em seguida, você configura seu perfil." : "";
  if (inviteCount === 0) {
    return `Você ainda não convidou ninguém. Dá para convidar depois, em Administração › Equipe.${next}`;
  }
  const created =
    inviteCount === 1 ? "1 convite criado" : `${inviteCount} convites criados`;
  const warning =
    uncopiedCount > 0
      ? ` ${uncopiedCount === 1 ? "1 convite ainda não teve o link copiado" : `${uncopiedCount} convites ainda não tiveram o link copiado`}. Depois de concluir, o link não aparece mais: só dá para cancelar e criar de novo, em Administração › Equipe.`
      : "";
  return `${created}. Quem aceitar já entra com tudo configurado.${warning}${next}`;
}

/** A pergunta e a explicação da exclusão de um setor: cita o que sai junto (turnos e itens). */
export function sectorDeleteDescription(sector: SetupSector): string {
  const parts: string[] = [];
  if (sector.shiftCount > 0)
    parts.push(pluralize(sector.shiftCount, "turno", "turnos"));
  if (sector.itemCount > 0)
    parts.push(pluralize(sector.itemCount, "item", "itens"));
  const noHistory = "Nada foi usado ainda, então não há histórico para perder.";
  if (parts.length === 0) return noHistory;
  const single =
    parts.length === 1 && (sector.shiftCount === 1 || sector.itemCount === 1);
  return `${joinNames(parts)} de ${sector.name} também ${single ? "sai" : "saem"}. ${noHistory}`;
}

export const ENTRY_DELETE_DESCRIPTION =
  "Nada foi usado ainda, então não há histórico para perder.";

export function cancelInviteTitle(label: string | null): string {
  return label ? `Cancelar o convite de ${label}?` : "Cancelar este convite?";
}
export const CANCEL_INVITE_DESCRIPTION = "O link para de funcionar.";
