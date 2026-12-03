import { joinNames } from "@/lib/plural";

// As regras de "o que falta" na configuração inicial. Puro e sem `server-only`: a tela valida o
// "Continuar" com ele e o servidor (`completeSetup`) revalida tudo com o MESMO código sobre o que leu do
// banco, então a tela e o servidor nunca divergem.

// As seis etapas do fluxo, na ordem da tela (o `?etapa=` da URL usa estas chaves).
export const SETUP_STEPS = [
  "setores",
  "turnos",
  "itens",
  "destinos",
  "revisao",
  "convites",
] as const;
export type SetupStep = (typeof SETUP_STEPS)[number];

export const SETUP_STEP_LABELS: Readonly<Record<SetupStep, string>> = {
  setores: "Setores",
  turnos: "Turnos",
  itens: "Itens",
  destinos: "Destinos",
  revisao: "Revisão",
  convites: "Convites",
};

export function isSetupStep(value: unknown): value is SetupStep {
  return (
    typeof value === "string" &&
    (SETUP_STEPS as readonly string[]).includes(value)
  );
}

// As etapas que cadastram algo e podem ter pendência; Revisão só as junta, e Convites não bloqueia nada.
export type SetupPendingStep = "setores" | "turnos" | "itens" | "destinos";

/** Um setor como a validação o enxerga: só os números que decidem se falta algo. */
export type SetupSectorCounts = {
  id: string;
  name: string;
  /** Turnos ATIVOS do setor. */
  shiftCount: number;
  /** Itens ATIVOS do setor. */
  itemCount: number;
};

/**
 * O que a validação lê. Só entram os registros que contam para a operação: setor ativo, e dele só os turnos
 * e itens ativos (um setor inativo está fora de uso, como na visão geral da administração); destino ativo.
 * Quem monta o snapshot (a tela, a partir do banco) já filtra assim.
 */
export type SetupValidationSnapshot = {
  sectors: readonly SetupSectorCounts[];
  /** Destinos ATIVOS. */
  destinationCount: number;
};

export type SetupPending = {
  step: SetupPendingStep;
  /** A mensagem do handoff, pronta para o stepper, o rodapé e a Revisão. */
  message: string;
  /** Nas etapas por setor (Turnos e Itens): os setores com a pendência, na ordem da lista. A aba da primeira é a que a tela seleciona. */
  sectorIds: readonly string[];
};

export const NO_SECTORS_MESSAGE = "Cadastre pelo menos um setor.";
export const NO_DESTINATIONS_MESSAGE = "Cadastre pelo menos um destino.";

/** "ULD e Carga ainda não têm turnos." / "Doca ainda não tem turnos." */
export function noShiftsMessage(sectorNames: readonly string[]): string {
  return `${joinNames(sectorNames)} ${sectorNames.length === 1 ? "ainda não tem" : "ainda não têm"} turnos.`;
}

/** "ULD e Carga ainda não têm itens." / "Doca ainda não tem itens." */
export function noItemsMessage(sectorNames: readonly string[]): string {
  return `${joinNames(sectorNames)} ${sectorNames.length === 1 ? "ainda não tem" : "ainda não têm"} itens.`;
}

/** Todas as pendências, na ordem das etapas (Setores, Turnos, Itens, Destinos). Vazia = pronto para seguir. */
export function setupPendings(
  snapshot: SetupValidationSnapshot,
): SetupPending[] {
  const pendings: SetupPending[] = [];

  if (snapshot.sectors.length === 0) {
    pendings.push({
      step: "setores",
      message: NO_SECTORS_MESSAGE,
      sectorIds: [],
    });
  }

  const withoutShifts = snapshot.sectors.filter(
    (sector) => sector.shiftCount === 0,
  );
  if (withoutShifts.length > 0) {
    pendings.push({
      step: "turnos",
      message: noShiftsMessage(withoutShifts.map((sector) => sector.name)),
      sectorIds: withoutShifts.map((sector) => sector.id),
    });
  }

  const withoutItems = snapshot.sectors.filter(
    (sector) => sector.itemCount === 0,
  );
  if (withoutItems.length > 0) {
    pendings.push({
      step: "itens",
      message: noItemsMessage(withoutItems.map((sector) => sector.name)),
      sectorIds: withoutItems.map((sector) => sector.id),
    });
  }

  if (snapshot.destinationCount === 0) {
    pendings.push({
      step: "destinos",
      message: NO_DESTINATIONS_MESSAGE,
      sectorIds: [],
    });
  }

  return pendings;
}

/**
 * O que impede de sair de uma etapa com "Continuar": nas etapas de cadastro, só as pendências dela; na
 * Revisão e em Convites (onde o botão é "Confirmar e continuar" e "Concluir"), todas. A Revisão lista cada
 * pendência com o botão "Ir para {etapa}" (o `step` de cada uma).
 */
export function blockingPendings(
  step: SetupStep,
  snapshot: SetupValidationSnapshot,
): SetupPending[] {
  const all = setupPendings(snapshot);
  if (step === "revisao" || step === "convites") return all;
  return all.filter((pending) => pending.step === step);
}

export type StepValidation =
  | { ok: true }
  | { ok: false; message: string; pendings: SetupPending[] };

/** O "Continuar" de uma etapa: `ok`, ou a primeira mensagem (a do rodapé) e todas as pendências que a travam. */
export function validateStep(
  step: SetupStep,
  snapshot: SetupValidationSnapshot,
): StepValidation {
  const pendings = blockingPendings(step, snapshot);
  const first = pendings[0];
  if (first === undefined) return { ok: true };
  return { ok: false, message: first.message, pendings };
}

/** As pendências de cada etapa: Setores, Turnos, Itens e Destinos as suas; Revisão todas; Convites nenhuma. */
export function pendingsByStep(
  snapshot: SetupValidationSnapshot,
): Record<SetupStep, SetupPending[]> {
  const all = setupPendings(snapshot);
  return {
    setores: all.filter((pending) => pending.step === "setores"),
    turnos: all.filter((pending) => pending.step === "turnos"),
    itens: all.filter((pending) => pending.step === "itens"),
    destinos: all.filter((pending) => pending.step === "destinos"),
    revisao: all,
    convites: [],
  };
}

/**
 * Onde a tela abre, derivada dos dados (não há rascunho nem etapa guardada): a primeira etapa com
 * pendência (sem setor → Setores; setor sem turno → Turnos; sem item → Itens; sem destino → Destinos);
 * com tudo certo, a Revisão. Quem saiu e voltou cai onde falta alguma coisa.
 */
export function initialStep(snapshot: SetupValidationSnapshot): SetupStep {
  return setupPendings(snapshot)[0]?.step ?? "revisao";
}

/**
 * A etapa pedida no `?etapa=`, sem deixar pular pendência: etapa desconhecida ou ausente vale a inicial; com
 * pendência, uma etapa à frente da primeira que a tem volta para ela (a URL não é um atalho para adiante);
 * voltar a uma etapa anterior sempre vale, e com tudo certo todas valem (inclusive Convites, depois de
 * "Confirmar e continuar").
 */
export function resolveStep(
  requested: unknown,
  snapshot: SetupValidationSnapshot,
): SetupStep {
  if (!isSetupStep(requested)) return initialStep(snapshot);
  const blockedAt = setupPendings(snapshot)[0]?.step;
  if (
    blockedAt !== undefined &&
    SETUP_STEPS.indexOf(requested) > SETUP_STEPS.indexOf(blockedAt)
  ) {
    return blockedAt;
  }
  return requested;
}
