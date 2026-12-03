// Campo de fundo cheio do fluxo de passagem (handoff #3, PD-E12): `Input` e `Textarea` com
// `variant="surface"`. O fundo muda conforme onde o campo está; o foco é um anel de 2px na tinta
// do tom (box-shadow, sem `outline-offset`) e o texto é de 16px em toda largura (nunca `md:text-sm`).
export type SurfaceFieldTone = "accent" | "card" | "on-danger" | "on-pastel";

export const SURFACE_FIELD_TONE: Record<SurfaceFieldTone, string> = {
  // Sobre cartão (`--card`): observação, ocorrências, recebimento e motivo.
  accent:
    "bg-accent placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-foreground",
  // Dentro de bloco `accent` (o compositor do preview).
  card: "bg-card placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-foreground",
  // Dentro do bloco `danger` (o motivo do cancelamento inline do preview, F): no escuro `--card` e
  // `--danger` têm a mesma luminância (1,01:1) e o campo sumiria no bloco; a borda `danger-foreground/60`
  // só no escuro desenha a fronteira (≥3:1 contra os dois, `themeContrast.test.ts`). No claro, como o card.
  "on-danger":
    "bg-card placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-foreground dark:border dark:border-danger-foreground/60",
  // No cartão amarelo: tinta fixa, igual nos dois temas (o placeholder usa o par medido sobre o amarelo).
  "on-pastel":
    "bg-on-pastel-soft text-on-pastel placeholder:text-on-highlight-muted focus-visible:ring-2 focus-visible:ring-on-pastel",
};
