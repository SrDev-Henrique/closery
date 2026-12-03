// As mensagens da configuração inicial: texto pronto em pt-BR, sem `server-only`, para o servidor devolver
// e a tela mostrar do mesmo jeito. As pendências de cada etapa (as do handoff) moram em `validation.ts`.

export const SETUP_COMPLETED_MESSAGE =
  "A configuração inicial já foi concluída. Para mexer no que já está salvo, use Administração.";

export const SAME_SECTOR_MESSAGE = "Escolha outro setor para copiar.";

export type StructureEntity = "setor" | "turno" | "item" | "destino";

// O DELETE bateu numa chave estrangeira: algo já usa o registro. Durante a configuração isso não deveria
// acontecer (nada foi usado ainda), por isso o texto manda o administrador para o caminho que existe depois.
const IN_USE: Record<StructureEntity, string> = {
  setor:
    "Este setor já tem pessoas, passagens ou solicitações ligadas a ele e não pode ser excluído.",
  turno: "Este turno já foi usado em passagens e não pode ser excluído.",
  item: "Este item já foi usado em passagens ou solicitações e não pode ser excluído.",
  destino: "Este destino já foi usado em solicitações e não pode ser excluído.",
};

export function inUseMessage(entity: StructureEntity): string {
  return IN_USE[entity];
}

export type CopyKind = "turnos" | "itens";

/** O setor de destino já tem registros: a cópia só vale para quem ainda não tem nenhum. */
export function copyTargetNotEmptyMessage(
  kind: CopyKind,
  sectorName: string,
): string {
  return `${sectorName} já tem ${kind}. A cópia só vale para um setor sem ${kind}.`;
}

/** O setor de origem não tem o que copiar. */
export function copySourceEmptyMessage(
  kind: CopyKind,
  sectorName: string,
): string {
  return `${sectorName} não tem ${kind} para copiar.`;
}
