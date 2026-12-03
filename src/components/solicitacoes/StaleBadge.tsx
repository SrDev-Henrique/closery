import { ClockAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { staleLabel } from "@/features/requests/stale";

// "Parada há N dias": o texto sempre, o ícone por padrão (nunca só cor).
// `showIcon={false}` só nas linhas do cartão do Início, como no protótipo.
// `size` (SE-E22, SF-E6): `md` (24, o de hoje), `lg` (26: Quadro, Lista e
// Tabela), `xl` (28: o preview) ou `2xl` (30: o cabeçalho da página).
export function StaleBadge({
  days,
  showIcon = true,
  size = "md",
  className,
}: {
  days: number;
  showIcon?: boolean;
  size?: "md" | "lg" | "xl" | "2xl";
  className?: string;
}) {
  return (
    <Badge variant="warning" size={size} className={className}>
      {showIcon && <ClockAlert aria-hidden="true" />}
      {staleLabel(days)}
    </Badge>
  );
}
