import {
  CircleCheck,
  CircleDot,
  CircleX,
  type LucideIcon,
  Truck,
} from "lucide-react";

import type { RequestStatus } from "@/lib/requestStatuses";

// Ícone e cor de cada status (a cor pertence ao status e nunca é ciclada).
// `buttonClass` é a cor do botão que MOVE PARA o status: o mesmo token do selo,
// mais borda transparente e o hover em brilho (`brightness(1.08)`, SE-E20:
// vale Lista, Quadro e preview). O `hover:bg-<token>` repete o fundo do
// repouso de propósito: o `Button` padrão traz `hover:bg-primary/80` e só um
// `hover:bg-*` do consumidor o vence no twMerge. Classes sempre inteiras no
// texto, para o Tailwind enxergá-las. O botão de cancelar usa
// variant="destructive", não este mapa.
// Visual novo (2026-11-27): Solicitada é neutra e Em separação / Trânsito é azul; a parada continua em warning (StaleBadge). Cancelada usa bg-accent porque no tema novo --muted é igual a --card.
// `dropClass` é o realce da COLUNA quando o cartão arrastado está sobre ela (`data-drop="over"`, gravado pelo
// `useBoardDrag`): o fundo na cor do status e o contorno `inset 0 0 0 2px` na tinta dele. Só as colunas do
// Quadro são alvo; a de Cancelada existe para o mapa ficar completo.
export const REQUEST_STATUS_STYLE: Readonly<
  Record<
    RequestStatus,
    {
      icon: LucideIcon;
      badgeClass: string;
      buttonClass: string;
      dropClass: string;
    }
  >
> = {
  requested: {
    icon: CircleDot,
    badgeClass: "bg-accent text-foreground",
    dropClass:
      "data-[drop=over]:bg-accent data-[drop=over]:shadow-[inset_0_0_0_2px_var(--foreground)]",
    buttonClass:
      "bg-accent text-foreground border-transparent hover:bg-accent hover:brightness-[1.08]",
  },
  in_transit: {
    icon: Truck,
    badgeClass: "bg-info text-info-foreground",
    dropClass:
      "data-[drop=over]:bg-info data-[drop=over]:shadow-[inset_0_0_0_2px_var(--info-foreground)]",
    buttonClass:
      "bg-info text-info-foreground border-transparent hover:bg-info hover:brightness-[1.08]",
  },
  delivered: {
    icon: CircleCheck,
    badgeClass: "bg-success text-success-foreground",
    dropClass:
      "data-[drop=over]:bg-success data-[drop=over]:shadow-[inset_0_0_0_2px_var(--success-foreground)]",
    buttonClass:
      "bg-success text-success-foreground border-transparent hover:bg-success hover:brightness-[1.08]",
  },
  cancelled: {
    icon: CircleX,
    badgeClass: "bg-accent text-muted-foreground",
    dropClass:
      "data-[drop=over]:bg-accent data-[drop=over]:shadow-[inset_0_0_0_2px_var(--muted-foreground)]",
    buttonClass:
      "bg-accent text-muted-foreground border-transparent hover:bg-accent hover:brightness-[1.08]",
  },
};
