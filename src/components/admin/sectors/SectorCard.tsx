import { Mail, Users } from "lucide-react";

import { SectorRowActions } from "@/components/admin/sectors/SectorRowActions";
import { Card } from "@/components/ui/card";
import type { SectorRow } from "@/features/admin/sectors";
import {
  SECTOR_COLOR_BG,
  SECTOR_COLOR_LABELS,
} from "@/features/sectors/colors";
import { pluralize } from "@/lib/plural";
import { cn } from "@/lib/utils";

// O cartão de um setor ATIVO: o bloco na cor do setor (chip com o nome da cor e o nome do setor, na tinta
// `on-pastel`), as duas linhas de contexto (pessoas ativas e convites pendentes) e as ações em metade da
// largura cada. Servidor: só desenha; as ações são um componente cliente.
export function SectorCard({ sector }: { sector: SectorRow }) {
  const noPeople = sector.activePeople === 0;
  const noInvites = sector.pendingInvites === 0;

  return (
    <li className="flex">
      <Card variant="panel" className="h-full w-full gap-[18px] p-2.5 pb-5">
        <div
          className={cn(
            "flex min-h-[132px] flex-col justify-between gap-7 rounded-[22px] px-[18px] pt-[18px] pb-4 text-on-pastel",
            SECTOR_COLOR_BG[sector.color],
          )}
        >
          <span className="self-start rounded-full bg-on-pastel-secondary px-2.5 py-[3px] font-mono text-[11px] leading-4 font-medium tracking-[0.06em] uppercase">
            {SECTOR_COLOR_LABELS[sector.color]}
          </span>
          <h2 className="font-heading text-[32px] leading-[normal] font-black tracking-[-0.03em] break-words">
            {sector.name}
          </h2>
        </div>

        <div className="flex flex-col gap-2 px-2.5 text-[14.5px] leading-[normal]">
          <p
            className={cn(
              "flex items-center gap-2.5",
              noPeople && "text-muted-foreground",
            )}
          >
            <Users aria-hidden="true" className="size-4" strokeWidth={2} />
            {noPeople
              ? "Nenhuma pessoa"
              : pluralize(
                  sector.activePeople,
                  "pessoa ativa",
                  "pessoas ativas",
                )}
          </p>
          <p
            className={cn(
              "flex items-center gap-2.5",
              noInvites && "text-muted-foreground",
            )}
          >
            <Mail aria-hidden="true" className="size-4" strokeWidth={2} />
            {noInvites
              ? "Nenhum convite pendente"
              : pluralize(
                  sector.pendingInvites,
                  "convite pendente",
                  "convites pendentes",
                )}
          </p>
        </div>

        <div className="flex gap-2 px-2.5">
          <SectorRowActions sector={sector} fill />
        </div>
      </Card>
    </li>
  );
}
