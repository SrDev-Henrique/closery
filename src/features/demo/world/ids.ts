import { createHash } from "node:crypto";

// Os ids do mundo inventado são DETERMINÍSTICOS: o mesmo nome dá sempre o mesmo id. A restauração diária
// apaga e recria a operação, e um link, um cookie de setor ou uma aba aberta antes da restauração continuam
// apontando para a mesma passagem, o mesmo setor e a mesma solicitação depois dela. Sem isso, todo dia
// o visitante cairia num "não encontrado" ao reabrir um endereço.
//
// UUID de versão 5 por nome (SHA-1 do texto, com os bits de versão e de variante): o banco aceita qualquer UUID.
export function demoUuid(...parts: readonly string[]): string {
  const hex = createHash("sha1")
    .update(`closery-demo:${parts.join("|")}`)
    .digest("hex");
  const variant = ((Number.parseInt(hex.charAt(16), 16) & 0x3) | 0x8).toString(
    16,
  );
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `5${hex.slice(13, 16)}`,
    `${variant}${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join("-");
}

// O id do usuário é texto (Better Auth). O prefixo deixa óbvio, num dump do banco, que a linha é do mundo inventado.
export function demoUserId(slug: string): string {
  return `demo-${slug}`;
}

export function demoSectorId(sectorKey: string): string {
  return demoUuid("sector", sectorKey);
}

export function demoShiftId(sectorKey: string, shiftKey: string): string {
  return demoUuid("shift", sectorKey, shiftKey);
}

export function demoItemId(sectorKey: string, itemKey: string): string {
  return demoUuid("item", sectorKey, itemKey);
}

export function demoDestinationId(destinationKey: string): string {
  return demoUuid("destination", destinationKey);
}
