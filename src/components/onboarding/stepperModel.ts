import {
  SETUP_STEP_LABELS,
  SETUP_STEPS,
  type SetupPending,
  type SetupStep,
} from "@/features/onboarding/validation";
import { pluralize } from "@/lib/plural";

import { REVIEW_PENDING_TITLE, STEP_DESCRIPTIONS } from "./stepCopy";

// O modelo do stepper: de onde a pessoa está, até onde já chegou e o que falta, sai o que cada etapa mostra
// (marcador, texto, estado para o leitor de tela e a linha de progresso). Puro: o componente só desenha.

/** Como a etapa aparece: o marcador e a cor do texto de baixo. */
export type StepStatus = "current" | "done" | "pending" | "idle";

export type StepCounts = {
  sectors: number;
  shifts: number;
  items: number;
  destinations: number;
  invites: number;
};

export type StepperItem = {
  step: SetupStep;
  /** 0 a 5. */
  index: number;
  label: string;
  /** O que o marcador mostra: número (atual e não iniciada), check (concluída) ou "!" (com pendência). */
  status: StepStatus;
  /** É a etapa em que a pessoa está (leva `aria-current="step"` e o anel). */
  isCurrent: boolean;
  /** Tem pendência a mostrar (o "!" e a mensagem em vermelho). Pode ser a atual. */
  hasPending: boolean;
  /** Já dá para ir até ela (a atual, as concluídas e as já alcançadas); as outras ficam `aria-disabled`. */
  reachable: boolean;
  /** O texto de baixo do rótulo: a descrição (atual), a contagem (concluída), a mensagem (pendência) ou nada. */
  description: string | null;
  /** Texto oculto para o leitor de tela. */
  stateText: string;
  /** O trecho de linha que sai desta etapa para a próxima está preenchido. */
  filled: boolean;
};

export type StepperInput = {
  current: SetupStep;
  /** A etapa mais avançada que a pessoa já alcançou (nunca atrás da atual). */
  furthest: SetupStep;
  /** Por etapa, as pendências (de `pendingsByStep`). */
  pendings: Readonly<Record<SetupStep, readonly SetupPending[]>>;
  /** As etapas em que a pessoa tentou seguir com pendência ("Continuar" travado), mais a Revisão ao chegar nela. */
  tried: ReadonlySet<SetupStep>;
  counts: StepCounts;
};

const STATE_TEXT = {
  current: "Etapa atual",
  done: "Concluída",
  pending: "Com pendência",
  idle: "Não iniciada",
  // Alcançada (dá para voltar a ela), mas a pessoa ainda não passou dela: não é "Não iniciada".
  visited: "Já visitada",
} as const;

export function stepIndex(step: SetupStep): number {
  return SETUP_STEPS.indexOf(step);
}

function doneDescription(step: SetupStep, counts: StepCounts): string {
  switch (step) {
    case "setores":
      return pluralize(counts.sectors, "setor", "setores");
    case "turnos":
      return pluralize(counts.shifts, "turno", "turnos");
    case "itens":
      return pluralize(counts.items, "item", "itens");
    case "destinos":
      return pluralize(counts.destinations, "destino", "destinos");
    case "revisao":
      return "Tudo conferido.";
    case "convites":
      return pluralize(counts.invites, "convite", "convites");
  }
}

/**
 * O estado de uma etapa mostra a pendência quando a pessoa já tentou seguir sem resolver (`tried`) ou já
 * chegou na Revisão (que lista tudo que falta): antes disso a etapa ainda não foi "cobrada". A Revisão em si
 * só é pendência depois de chegar nela.
 */
export function showsPending(
  step: SetupStep,
  pendings: StepperInput["pendings"],
  tried: ReadonlySet<SetupStep>,
): boolean {
  if (step === "convites") return false;
  if (pendings[step].length === 0) return false;
  if (step === "revisao") return tried.has("revisao");
  return tried.has(step) || tried.has("revisao");
}

/** A mensagem que a etapa mostra no lugar da descrição quando tem pendência. */
export function pendingMessage(
  step: SetupStep,
  pendings: StepperInput["pendings"],
): string | null {
  if (step === "revisao") return `${REVIEW_PENDING_TITLE}.`;
  return pendings[step][0]?.message ?? null;
}

export function buildStepper(input: StepperInput): StepperItem[] {
  const currentIndex = stepIndex(input.current);
  const furthestIndex = Math.max(currentIndex, stepIndex(input.furthest));

  return SETUP_STEPS.map((step, index) => {
    const isCurrent = index === currentIndex;
    const hasPending = showsPending(step, input.pendings, input.tried);
    const isDone =
      !isCurrent && (index < currentIndex || index < furthestIndex);

    let status: StepStatus;
    if (isCurrent && !hasPending) status = "current";
    else if (hasPending) status = "pending";
    else if (isDone) status = "done";
    else status = "idle";

    let description: string | null = null;
    if (hasPending) description = pendingMessage(step, input.pendings);
    else if (isCurrent) description = STEP_DESCRIPTIONS[step];
    else if (isDone) description = doneDescription(step, input.counts);

    const visited = status === "idle" && index <= furthestIndex;
    const stateText = isCurrent
      ? hasPending
        ? `${STATE_TEXT.current}, ${STATE_TEXT.pending.toLowerCase()}`
        : STATE_TEXT.current
      : visited
        ? STATE_TEXT.visited
        : STATE_TEXT[status];

    return {
      step,
      index,
      label: SETUP_STEP_LABELS[step],
      status,
      isCurrent,
      hasPending,
      reachable: index <= furthestIndex,
      description,
      stateText,
      filled: index < furthestIndex,
    };
  });
}

/** O anúncio do leitor de tela ao trocar de etapa: "Etapa 2 de 6: Turnos". */
export function stepAnnouncement(step: SetupStep): string {
  return `Etapa ${stepIndex(step) + 1} de ${SETUP_STEPS.length}: ${SETUP_STEP_LABELS[step]}`;
}

/** A cor de cada fatia da barra do celular: feitas e atual em tinta, pendência em vermelho, o resto apagado. */
export type SegmentTone = "ink" | "danger" | "idle";

export function segmentTone(item: StepperItem): SegmentTone {
  if (item.hasPending) return "danger";
  if (item.isCurrent || item.status === "done") return "ink";
  return "idle";
}
