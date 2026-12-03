import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import type { SectorChoice } from "@/features/admin/sectors";
import { SECTOR_COLOR_BG } from "@/features/sectors/colors";
import { cn } from "@/lib/utils";

// As abas de setor de Turnos e Itens (`?setor=<id>`), no visual novo: uma linha rolável na horizontal (sem
// rolagem da página; no celular ela vai de ponta a ponta da tela, com o padding de 16 devolvido por dentro) de
// pílulas de 44px com a bolinha de 10px na cor do setor e o nome (Satoshi 15/700). A ativa é `primary`, as
// outras `card`. Continuam links reais (`<nav aria-label="Setor">`): funciona sem JS e preserva o histórico.
// A bolinha é só enfeite (`aria-hidden`): o nome acessível é o do setor, e a cor nunca é a única pista.
export function SectorSwitcher({
  sectors,
  selectedId,
  pathname,
}: {
  sectors: readonly SectorChoice[];
  selectedId: string;
  pathname: "/admin/turnos" | "/admin/itens";
}) {
  return (
    <nav aria-label="Setor">
      <ul className="relative -mx-1 -my-1 flex gap-2 overflow-x-auto overscroll-x-contain px-1 py-1 [scrollbar-width:none] max-md:-mx-4 max-md:px-4 [&::-webkit-scrollbar]:hidden">
        {sectors.map((sector) => {
          const selected = sector.id === selectedId;
          return (
            <li key={sector.id} className="flex-none">
              <Link
                href={`${pathname}?setor=${encodeURIComponent(sector.id)}`}
                aria-current={selected ? "page" : undefined}
                className={cn(
                  buttonVariants({
                    variant: selected ? "default" : "surface",
                    size: "pill-sm",
                  }),
                  "gap-[9px] pr-4 pl-3.5 text-[15px] leading-[normal]",
                  selected && "hover:bg-primary",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-2.5 flex-none rounded-full",
                    SECTOR_COLOR_BG[sector.color],
                  )}
                />
                {sector.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
