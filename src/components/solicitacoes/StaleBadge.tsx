import { ClockAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { staleLabel } from "@/features/requests/stale";

// "Parada há N dias": o texto sempre, o ícone por padrão (nunca só cor).
// `showIcon={false}` só nas linhas do cartão do Início, como no protótipo.
// `size` (SE-E22): `md` (24, o de hoje) ou `lg` (26: Quadro, Lista e Tabela).
export function StaleBadge({
  days,
  showIcon = true,
  size = "md",
  className,
}: {
  days: number;
  showIcon?: boolean;
  size?: "md" | "lg";
  className?: string;
}) {
  return (
    <Badge variant="warning" size={size} className={className}>
      {showIcon && <ClockAlert aria-hidden="true" />}
      {staleLabel(days)}
    </Badge>
  );
}
