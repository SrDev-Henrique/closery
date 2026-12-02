"use client";

import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { moveLabel } from "@/features/requests/status";
import type { BoardStatus } from "@/features/requests/types";
import { cn } from "@/lib/utils";

import { REQUEST_STATUS_STYLE } from "./statusStyle";

type MoveStatusButtonSize = "sm" | "default" | "page" | "sheet";

// A pele de cada tamanho, em classes inteiras (o Tailwind não lê classe montada
// por template). `sm` e `default` são os do cartão do Quadro e da Lista e não
// mudam; `page` (a página da solicitação, SF-E8) e `sheet` (o preview) são
// opt-in. O `className` do chamador entra por último.
const SIZE: Readonly<
  Record<
    MoveStatusButtonSize,
    {
      button: "sm" | "default" | "pill-md" | "pill-sm";
      className: string;
      label: string;
    }
  >
> = {
  sm: { button: "sm", className: "", label: "min-w-0 truncate" },
  default: { button: "default", className: "", label: "min-w-0 truncate" },
  // 52 de altura mínima (cresce se o rótulo quebrar a 390), largura toda, padding
  // 0 18 0 16, Satoshi 700 15 (o `leading-[normal]` vem depois do `text-[15px]`).
  page: {
    button: "pill-md",
    className:
      "h-auto min-h-[52px] w-full justify-start gap-2.5 py-0 pl-4 pr-[18px] text-[15px] leading-[normal] whitespace-normal",
    label: "min-w-0 flex-1 text-left break-words",
  },
  // 44, padding 0 18 0 14, gap 8, Satoshi 700 14, ícone 16 (o da `pill-sm`), sem quebra.
  sheet: {
    button: "pill-sm",
    className: "gap-2 pl-3.5 pr-[18px] whitespace-nowrap",
    label: "min-w-0 truncate",
  },
};

// Ação que muda status: o texto nomeia o resultado e a cor é a do status de
// destino (ui-rules §2.4). `size="page"` põe a seta à direita (a pele da página).
export function MoveStatusButton({
  to,
  onClick,
  disabled = false,
  size = "default",
  className,
}: {
  to: BoardStatus;
  onClick: () => void;
  disabled?: boolean;
  size?: MoveStatusButtonSize;
  className?: string;
}) {
  const { icon: Icon, buttonClass } = REQUEST_STATUS_STYLE[to];
  const skin = SIZE[size];
  return (
    <Button
      type="button"
      size={skin.button}
      className={cn(buttonClass, skin.className, className)}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon aria-hidden="true" />
      <span className={skin.label}>{moveLabel(to)}</span>
      {size === "page" && (
        <ArrowRight aria-hidden="true" className="size-4 opacity-70" />
      )}
    </Button>
  );
}
