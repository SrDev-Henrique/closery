import type { SetupSector } from "@/features/onboarding/snapshot";
import type { SetupStep } from "@/features/onboarding/validation";

import type { EntryTarget } from "./SetupDialogs";

// Os textos do tour da demonstração (a tela de Configuração aberta com a operação já montada). Arquivo puro: a tela e
// o teste leem daqui. Os da Configuração de verdade ficam em `stepCopy.ts` e não mudam.

/** O aviso do topo: o que a tela é e que o que a pessoa mexer volta ao original. */
export const TOUR_NOTICE =
  "Esta é a demonstração da configuração inicial, com a operação de exemplo já cadastrada. O que você mudar aqui volta ao original todo dia.";

export const TOUR_SKIP_LABEL = "Pular para o Início";
export const TOUR_SKIP_BUSY_LABEL = "Saindo…";
export const TOUR_COMPLETE_LABEL = "Concluir";
export const TOUR_COMPLETE_BUSY_LABEL = "Concluindo…";

export const TOUR_SIDEBAR_INTRO =
  "Veja como a operação do Closery é montada, etapa por etapa. Dá para criar, editar e desativar à vontade: nada aqui é definitivo.";

// O subtítulo das etapas que falam de excluir ou de convidar, que no tour não valem.
export const TOUR_STEP_SUBTITLES: Readonly<Partial<Record<SetupStep, string>>> =
  {
    revisao:
      "Confira tudo antes de seguir. Dá para alterar ou desativar qualquer informação aqui.",
    convites:
      "Na demonstração não há convites a criar. Quando terminar de olhar, conclua para ir ao Início.",
  };

export const TOUR_INVITES_TITLE =
  "Na demonstração qualquer pessoa cria a própria conta e entra como administrador.";
export const TOUR_INVITES_NOTE =
  "Por isso não há convites a criar aqui. Em uma operação de verdade, é nesta etapa que você chama a equipe, um link por pessoa.";

/** "Desativado." / "Reativado.": o toast de quando a ação dá certo. */
export const DEACTIVATED_TOAST = "Desativado.";
export const REACTIVATED_TOAST = "Reativado.";

const DEACTIVATE_DESCRIPTION =
  "Sai das listas e das passagens novas, mas o histórico fica. Dá para reativar nesta etapa.";

/** A pergunta e a explicação do "Desativar" de um registro (o par do `deleteCopy` da Configuração). */
export function deactivateCopy(target: EntryTarget | null): {
  title: string;
  description: string;
  confirmLabel: string;
} {
  if (!target) {
    return { title: "Desativar?", description: "", confirmLabel: "Desativar" };
  }
  switch (target.kind) {
    case "sector":
      return {
        title: `Desativar ${target.sector.name}?`,
        description: sectorDeactivateDescription(target.sector),
        confirmLabel: "Desativar setor",
      };
    case "shift":
      return {
        title: `Desativar ${target.shift.name} de ${target.sector.name}?`,
        description: DEACTIVATE_DESCRIPTION,
        confirmLabel: "Desativar",
      };
    case "item":
      return {
        title: `Desativar ${target.item.name} de ${target.sector.name}?`,
        description: DEACTIVATE_DESCRIPTION,
        confirmLabel: "Desativar",
      };
    case "destination":
      return {
        title: `Desativar ${target.destination.name}?`,
        description: DEACTIVATE_DESCRIPTION,
        confirmLabel: "Desativar",
      };
  }
}

// O setor tem uma regra a mais (o servidor recusa desativar com pessoas ou convites pendentes): a explicação avisa antes.
function sectorDeactivateDescription(sector: SetupSector): string {
  return `${sector.name} sai das listas e das passagens novas, mas o histórico fica, e dá para reativar nesta etapa. Um setor com pessoas ativas ou convites pendentes não pode ser desativado.`;
}
