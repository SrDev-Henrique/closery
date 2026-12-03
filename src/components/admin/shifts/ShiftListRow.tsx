import { Moon, TriangleAlert } from "lucide-react";

import { InactiveBadge } from "@/components/admin/InactiveBadge";
import {
  formatDuration,
  formatOverlapWarning,
} from "@/features/admin/shiftRules";
import type { ShiftRow } from "@/features/admin/shifts";
import { cn } from "@/lib/utils";

import { ShiftRowActions } from "./ShiftRowActions";

// Os avisos da linha são chips que não bloqueiam nada: a sobreposição em `warning` (com `TriangleAlert`) e a
// travessia da meia-noite em `accent` (com `Moon`, o fundo de estado dentro de `card`). O texto diz tudo; o
// ícone é enfeite.
const CHIP_CLASS =
  "inline-flex min-h-7 items-center gap-1.5 rounded-full px-3 py-1 text-[13px] leading-[normal] font-semibold";

// A linha de um turno na lista de `/admin/turnos`: nome (Satoshi 16/700) e, embaixo, o horário em Geist Mono 13
// com a duração em `muted-foreground`; as ações à direita (no celular descem para baixo do nome) e os avisos
// em chips. O inativo fica na mesma lista, com nome e horário apagados e o selo. Servidor: só desenha; as ações
// são um componente cliente.
export function ShiftListRow({ shift }: { shift: ShiftRow }) {
  const hasChips = shift.overlaps.length > 0 || shift.crossesMidnight;

  return (
    <li className="flex flex-col gap-3 border-t border-border py-4 first:border-t-0">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "font-heading text-base leading-[normal] font-bold break-words",
                !shift.active && "text-muted-foreground",
              )}
            >
              {shift.name}
            </span>
            {!shift.active && <InactiveBadge />}
          </span>
          <span className="flex items-baseline gap-2">
            <span
              className={cn(
                "font-mono text-[13px] leading-[normal] font-medium tabular-nums",
                !shift.active && "text-muted-foreground",
              )}
            >
              {`${shift.startsAt}\u{2013}${shift.endsAt}`}
            </span>
            <span className="text-[13px] leading-[normal] text-muted-foreground">
              {formatDuration(shift)}
            </span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <ShiftRowActions shift={shift} />
        </div>
      </div>
      {hasChips && (
        <ul
          aria-label={`Avisos de ${shift.name}`}
          className="flex flex-wrap gap-2"
        >
          {shift.overlaps.map((warning) => (
            <li
              key={warning.shiftId}
              className={cn(CHIP_CLASS, "bg-warning text-warning-foreground")}
            >
              <TriangleAlert
                aria-hidden="true"
                strokeWidth={2.2}
                className="size-3.5 flex-none"
              />
              {formatOverlapWarning(warning)}
            </li>
          ))}
          {shift.crossesMidnight && (
            <li className={cn(CHIP_CLASS, "bg-accent text-foreground")}>
              <Moon
                aria-hidden="true"
                strokeWidth={2.2}
                className="size-3.5 flex-none"
              />
              Atravessa a meia-noite
            </li>
          )}
        </ul>
      )}
    </li>
  );
}
