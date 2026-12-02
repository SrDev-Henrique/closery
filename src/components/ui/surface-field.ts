// Campo de fundo cheio do fluxo de passagem (handoff #3, PD-E12): `Input` e `Textarea` com
// `variant="surface"`. O fundo muda conforme onde o campo está; o foco é um anel de 2px na tinta
// do tom (box-shadow, sem `outline-offset`) e o texto é de 16px em toda largura (nunca `md:text-sm`).
export type SurfaceFieldTone = "accent" | "card" | "on-pastel";

export const SURFACE_FIELD_TONE: Record<SurfaceFieldTone, string> = {
  // Sobre cartão (`--card`): observação, ocorrências, recebimento e motivo.
  accent:
    "bg-accent placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-foreground",
  // Dentro de bloco `accent` ou `danger` (a F).
  card: "bg-card placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-foreground",
  // No cartão amarelo: tinta fixa, igual nos dois temas (o placeholder usa o par medido sobre o amarelo).
  "on-pastel":
    "bg-on-pastel-soft text-on-pastel placeholder:text-on-highlight-muted focus-visible:ring-2 focus-visible:ring-on-pastel",
};
