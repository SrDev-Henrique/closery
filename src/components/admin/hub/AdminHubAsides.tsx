import { Mail } from "lucide-react";

import { AvatarStack } from "@/components/app-shell/AvatarStack";
import { Badge } from "@/components/ui/badge";
import { HUB_TEAM_AVATARS } from "@/features/admin/hubLimits";
import { SECTOR_COLOR_BG, type SectorColor } from "@/features/sectors/colors";
import { avatarTilt } from "@/lib/avatarTilt";
import { avatarUrl } from "@/lib/avatarUrl";
import { pluralize } from "@/lib/plural";
import { cn } from "@/lib/utils";

// O lado direito da base de dois cartões do hub de /admin. Os dois são decorativos: o que dizem já está no nome
// acessível do cartão (a contagem de pessoas e de convites) e a cor do setor nunca é a única informação.

// A Equipe: a pilha de até 6 avatares de 40 (a moldura e a inclinação da chave de cada pessoa, como na linha da
// tabela da Equipe, com 10px de sobreposição) e, abaixo dela, o selo dos convites pendentes, que só existe com
// pelo menos um. Sem pessoas e sem convites não desenha nada.
export function HubTeamAside({
  personIds,
  pendingInvites,
}: {
  personIds: readonly string[];
  pendingInvites: number;
}) {
  const avatars = personIds.slice(0, HUB_TEAM_AVATARS).map((id) => ({
    id,
    src: avatarUrl(id),
    tilt: Number.parseFloat(avatarTilt(id)),
  }));
  if (avatars.length === 0 && pendingInvites === 0) return null;

  return (
    <div className="flex flex-col items-end gap-3">
      <AvatarStack avatars={avatars} size={40} overlap={10} />
      {pendingInvites > 0 ? (
        <Badge variant="info" size="xl" className="h-[30px] gap-[7px]">
          <Mail aria-hidden="true" />
          {pluralize(pendingInvites, "convite pendente", "convites pendentes")}
        </Badge>
      ) : null}
    </div>
  );
}

// Os Setores: uma bolinha de 14 por setor ativo, na cor dele, com um anel de 2 na cor do cartão (que acompanha o
// hover do cartão: o grupo `hub` é o do link). Duas bolinhas da mesma cor são dois setores: a chave leva a ordem
// da repetição. Sem setores não desenha nada.
export function HubSectorDots({ colors }: { colors: readonly SectorColor[] }) {
  if (colors.length === 0) return null;
  const seen = new Map<SectorColor, number>();

  return (
    <div
      aria-hidden="true"
      data-slot="hub-sector-dots"
      className="flex gap-1.5"
    >
      {colors.map((color) => {
        const order = (seen.get(color) ?? 0) + 1;
        seen.set(color, order);
        return (
          <span
            key={`${color}-${order}`}
            data-slot="hub-sector-dot"
            className={cn(
              "size-3.5 rounded-full ring-2 ring-card group-hover/hub:ring-accent",
              SECTOR_COLOR_BG[color],
            )}
          />
        );
      })}
    </div>
  );
}
