import { type LucideIcon, Package, Sigma } from "lucide-react";

import { InactiveBadge } from "@/components/admin/InactiveBadge";
import { Badge } from "@/components/ui/badge";
import {
  ITEM_KIND_LABELS,
  ITEM_UNIT_LABELS,
  OTHER_UNIT,
  splitUnit,
} from "@/features/admin/itemOptions";
import type { ItemRow } from "@/features/admin/items";
import type { ItemKind } from "@/lib/itemKinds";
import { cn } from "@/lib/utils";
import { ItemMoveControls } from "./ItemMoveControls";
import { ItemRowActions } from "./ItemRowActions";
import { ITEM_CELL, ITEM_ROW_GRID_CLASS } from "./itemGrid";

// Mostra o rótulo da lista ("Rolo"), igual ao select; "Outro" mostra o texto gravado.
function unitLabel(unit: string): string {
  const { choice } = splitUnit(unit);
  return choice === OTHER_UNIT ? unit : ITEM_UNIT_LABELS[choice];
}

// O tipo é um chip de 26px: Controle em `info` com `Sigma` (soma no período), Estoque em `success` com `Package`
// (vale a última contagem). O texto diz tudo; o ícone é enfeite.
const KIND_CHIP = {
  control: { variant: "info", Icon: Sigma },
  stock: { variant: "success", Icon: Package },
} as const satisfies Record<
  ItemKind,
  { variant: "info" | "success"; Icon: LucideIcon }
>;

// A linha de um item na tabela de `/admin/itens`: a posição na ordem da passagem (`position`, "01", "02"…, contada
// na lista inteira do setor, somando o deslocamento da página) com os ↑ ↓; o nome (Satoshi 16/700, quebra linha);
// a unidade; o tipo; e as ações. O inativo fica na mesma lista, com nome e unidade apagados, o chip do tipo sem
// cor e o selo; ele mantém os ↑ ↓ e troca "Desativar" por "Reativar". Servidor: só desenha; os ↑ ↓ e as ações são
// componentes cliente.
export function ItemListRow({
  item,
  position,
}: {
  item: ItemRow;
  position: number;
}) {
  const chip = KIND_CHIP[item.kind];

  return (
    <li
      className={cn(
        ITEM_ROW_GRID_CLASS,
        "border-t border-border py-[18px] first:border-t-0 @min-[960px]/main:py-3",
      )}
    >
      <div
        className={cn(
          ITEM_CELL.name,
          "flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1",
        )}
      >
        <span
          className={cn(
            "font-heading text-base leading-[1.35] font-bold break-words",
            !item.active && "text-muted-foreground",
          )}
        >
          {item.name}
        </span>
        {!item.active && <InactiveBadge />}
      </div>
      <span
        className={cn(
          ITEM_CELL.unit,
          "min-w-0 text-[14.5px] leading-[normal] break-words text-muted-foreground",
        )}
      >
        {unitLabel(item.unit)}
      </span>
      <Badge
        variant={item.active ? chip.variant : "outline"}
        size="lg"
        className={cn(
          ITEM_CELL.kind,
          // Inativo: contorno e tinta apagados em vez da cor do tipo (o `border` devolve a borda que o `lg` tira).
          !item.active && "border text-muted-foreground",
        )}
      >
        <chip.Icon aria-hidden="true" strokeWidth={2.2} />
        {ITEM_KIND_LABELS[item.kind]}
      </Badge>
      {/* Muito estreito (360px), o grupo ↑ ↓ pode não caber ao lado das ações: quebra para baixo da posição em vez de sobrepor. */}
      <div
        className={cn(
          ITEM_CELL.order,
          "flex min-w-0 flex-wrap items-center gap-y-2",
        )}
      >
        <span
          aria-hidden="true"
          className="w-8 flex-none font-mono text-xs leading-[normal] font-medium text-muted-foreground tabular-nums"
        >
          {String(position).padStart(2, "0")}
        </span>
        <ItemMoveControls item={item} />
      </div>
      <div className={cn(ITEM_CELL.actions, "flex items-center gap-2")}>
        <ItemRowActions item={item} />
      </div>
    </li>
  );
}
