import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";

// O vazio de uma lista de cadastro: o cartão `panel` com o título (Satoshi 900, 22px), o que fazer a seguir e o
// botão que abre o modal de criar. O `EmptyState` de antes serve ao Dashboard e ao Início e continua como é.
// Servidor: só desenha; o `action` é um componente cliente.
export function CadastroEmpty({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <Card variant="panel" className="items-start gap-4">
      <div className="flex flex-col gap-1.5">
        <h2 className="font-heading text-[22px] leading-[normal] font-black tracking-[-0.02em]">
          {title}
        </h2>
        <p className="text-[15px] leading-[1.5] text-pretty text-muted-foreground">
          {description}
        </p>
      </div>
      {action}
    </Card>
  );
}
