"use client";

import { ChevronDown } from "lucide-react";
import * as m from "motion/react-m";
import { useState } from "react";

import { chevronMotion } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

// "Demais itens: 0 (N)": os itens zerados e sem observação do resumo, recolhidos num acordeão
// (raio 24, 56px de altura mínima, chevron que gira). O `<details>` é o nativo; a lista fica no
// DOM mesmo recolhida. Só o chevron tem movimento: nada anima na carga, e com movimento
// reduzido ele troca na hora.
export function ZeroedItems({
  count,
  items,
}: {
  count: number;
  items: readonly { itemId: string; name: string }[];
}) {
  const reduce = usePrefersReducedMotion();
  const [open, setOpen] = useState(false);
  if (count === 0) return null;

  const chevron = chevronMotion(open, reduce);
  return (
    <details
      data-slot="zeroed-items"
      className="overflow-hidden rounded-[24px] bg-card"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-[22px] font-heading text-base leading-[normal] font-bold outline-none select-none focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-foreground focus-visible:outline-solid [&::-webkit-details-marker]:hidden">
        <span>{`Demais itens: 0 (${count})`}</span>
        <m.span
          data-slot="zeroed-chevron"
          className="flex text-muted-foreground"
          initial={false}
          animate={chevron.animate}
          transition={chevron.transition}
        >
          <ChevronDown
            aria-hidden="true"
            strokeWidth={2.4}
            className="size-4"
          />
        </m.span>
      </summary>
      <ul className="flex flex-col gap-1.5 px-[22px] pb-4 text-muted-foreground">
        {items.map((line) => (
          <li
            key={line.itemId}
            className="min-w-0 leading-[normal] break-words"
          >
            {line.name}
          </li>
        ))}
      </ul>
    </details>
  );
}
