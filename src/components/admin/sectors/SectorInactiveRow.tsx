import { InactiveBadge } from "@/components/admin/InactiveBadge";
import { SectorRowActions } from "@/components/admin/sectors/SectorRowActions";
import type { SectorRow } from "@/features/admin/sectors";
import { SECTOR_COLOR_BG } from "@/features/sectors/colors";
import { cn } from "@/lib/utils";

// A linha de um setor INATIVO, na seção "Inativos": a amostra da cor esmaecida, o nome apagado com o selo, a nota
// do que fica guardado e os botões "Editar" e "Reativar" (no celular eles descem para baixo do nome).
// Servidor: só desenha; as ações são um componente cliente.
export function SectorInactiveRow({ sector }: { sector: SectorRow }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3.5 gap-y-3 rounded-3xl bg-card py-3.5 pr-3.5 pl-[18px] max-md:pl-3.5">
      <span
        aria-hidden="true"
        className={cn(
          "size-9 flex-none rounded-[10px] opacity-50",
          SECTOR_COLOR_BG[sector.color],
        )}
      />
      <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-[3px]">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-base leading-[normal] font-bold break-words text-muted-foreground">
            {sector.name}
          </span>
          <InactiveBadge />
        </span>
        <span className="text-[13.5px] leading-[normal] text-muted-foreground">
          Turnos e itens dele ficam guardados e voltam ao reativar.
        </span>
      </div>
      <div className="flex items-center gap-2">
        <SectorRowActions sector={sector} />
      </div>
    </li>
  );
}
