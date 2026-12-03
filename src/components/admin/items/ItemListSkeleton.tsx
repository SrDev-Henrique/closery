import { ArrowUpDown } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import { ITEM_CELL, ITEM_COLUMNS_CLASS, ITEM_ROW_GRID_CLASS } from "./itemGrid";

// O esqueleto da tabela de itens, com a mesma grade da lista real (a nota da ordem, o cartão com o cabeçalho que
// só existe com a área útil de 960px ou mais e as linhas): a posição e os dois círculos ↑ ↓, o nome, a unidade, o
// chip do tipo e as duas ações. Servidor: só desenha.
export function ItemListSkeleton({ rows = 5 }: { rows?: number }) {
  const keys = Array.from({ length: rows }, (_, index) => `item-${index}`);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 text-muted-foreground">
        <ArrowUpDown aria-hidden="true" className="size-4 flex-none" />
        <Skeleton className="h-3.5 w-64 max-w-full" />
      </div>
      <Card variant="panel" className="gap-0 py-2 max-md:py-1">
        <div
          aria-hidden="true"
          className={cn(
            "hidden border-b border-border pt-3 pb-2.5 @min-[960px]/main:grid",
            ITEM_COLUMNS_CLASS,
          )}
        >
          <Skeleton className="h-3 w-12" />
          <Skeleton className="h-3 w-10" />
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-10" />
          <Skeleton className="ml-auto h-3 w-12" />
        </div>
        <ol aria-busy="true" aria-label="Carregando" className="flex flex-col">
          {keys.map((key) => (
            <li
              key={key}
              className={cn(
                ITEM_ROW_GRID_CLASS,
                "border-t border-border py-[18px] first:border-t-0 @min-[960px]/main:py-3",
              )}
            >
              <Skeleton className={cn(ITEM_CELL.name, "h-5 w-48 max-w-full")} />
              <Skeleton className={cn(ITEM_CELL.unit, "h-4 w-16")} />
              <Skeleton
                className={cn(ITEM_CELL.kind, "h-[26px] w-24 rounded-full")}
              />
              <div className={cn(ITEM_CELL.order, "flex items-center gap-1")}>
                <Skeleton className="mr-3 h-3 w-5 flex-none" />
                <Skeleton className="size-9 rounded-full max-md:size-11" />
                <Skeleton className="size-9 rounded-full max-md:size-11" />
              </div>
              <div className={cn(ITEM_CELL.actions, "flex items-center gap-2")}>
                <Skeleton className="h-10 w-[70px] rounded-full max-md:h-11" />
                <Skeleton className="h-10 w-[93px] rounded-full max-md:h-11" />
              </div>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
