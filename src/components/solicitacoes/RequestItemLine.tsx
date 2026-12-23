"use client";

import { Trash2 } from "lucide-react";

import { QuantityCounter } from "@/components/passagens/QuantityCounter";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { REQUEST_ITEM_MIN_QUANTITY } from "@/features/requests/limits";

// Uma linha da lista de itens da nova solicitação: nome com a unidade embaixo, contador (pílula `card`, porque
// o bloco já é `accent`) e o remover. O nome tem 110px de base: quando não cabe ao lado dos controles, o
// contador e a lixeira descem juntos para a segunda linha, à direita. Não há select: para trocar o item,
// remove-se a linha e escolhe-se outro.
export function RequestItemLine({
  lineKey,
  name,
  unit,
  quantity,
  disabled,
  onQuantityChange,
  onRemove,
}: {
  lineKey: number;
  name: string;
  unit: string;
  quantity: number;
  disabled: boolean;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
}) {
  return (
    <li
      data-line={lineKey}
      className="mr-2 ml-4 flex flex-wrap items-center gap-2 py-2.5 [&+li]:border-t [&+li]:border-border"
    >
      <div className="flex min-w-0 flex-[1_1_110px] flex-col break-words">
        <span className="text-[15px] leading-[1.3] font-semibold">{name}</span>
        <span className="text-[13px] leading-[normal] text-muted-foreground">
          {unit}
        </span>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <QuantityCounter
          label={name}
          unit={unit}
          showUnit={false}
          tone="card"
          value={quantity}
          min={REQUEST_ITEM_MIN_QUANTITY}
          disabled={disabled}
          onChange={onQuantityChange}
        />
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-pill"
                className="flex-none rounded-full text-muted-foreground hover:bg-danger hover:text-danger-foreground dark:hover:bg-danger"
                aria-label={`Remover ${name}`}
                disabled={disabled}
                onClick={onRemove}
              />
            }
          >
            <Trash2 aria-hidden="true" className="size-[17px]" />
          </TooltipTrigger>
          <TooltipContent>Remover item</TooltipContent>
        </Tooltip>
      </div>
    </li>
  );
}
