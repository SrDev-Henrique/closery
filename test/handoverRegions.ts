import { within } from "@testing-library/react";

// O `RailLayout` põe o rail e a barra no DOM nas duas larguras e o CSS esconde um deles (PD-E3). O jsdom
// não tem o CSS: os dois aparecem, então todo texto de status e todo botão de ação existe duas vezes.
// Os testes de unidade escopam a consulta pela região; a prova de "só um visível" é do E2E.
export type RegionSlot = "rail" | "bar";

export function region(slot: RegionSlot) {
  const node = document.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
  if (!node) throw new Error(`a região "${slot}" não está no DOM`);
  return within(node);
}
