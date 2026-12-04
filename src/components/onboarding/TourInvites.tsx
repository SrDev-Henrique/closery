import { Card } from "@/components/ui/card";

import { TOUR_INVITES_NOTE, TOUR_INVITES_TITLE } from "./tourCopy";

// A etapa Convites no tour da demonstração: lá qualquer pessoa cria a própria conta e entra como administrador,
// então não há convite a criar. Só a explicação, no lugar do formulário e da lista.
export function TourInvites() {
  return (
    <Card
      variant="panel"
      data-slot="tour-invites"
      className="flex flex-col gap-2 p-6"
    >
      <h2 className="font-heading text-xl leading-[1.2] font-black tracking-[-0.02em] text-pretty">
        {TOUR_INVITES_TITLE}
      </h2>
      <p className="text-[15px] leading-normal text-muted-foreground text-pretty">
        {TOUR_INVITES_NOTE}
      </p>
    </Card>
  );
}
