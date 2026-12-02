import { Badge } from "@/components/ui/badge";
import { REQUEST_STATUS_LABEL } from "@/features/requests/status";
import type { RequestStatus } from "@/lib/requestStatuses";
import { cn } from "@/lib/utils";

import { REQUEST_STATUS_STYLE } from "./statusStyle";

// Status nunca só cor: o texto vem sempre e, por padrão, o ícone junto.
// `showIcon={false}` só nas linhas do cartão do Início (o protótipo não tem
// ícone ali; o texto continua dizendo o status). Pílula que nunca quebra
// linha; a cor vem do `statusStyle`. `size` (SE-E22): `md` (24, o de hoje:
// Início e passagem) ou `lg` (26: Quadro, Lista e Tabela).
export function RequestStatusBadge({
  status,
  showIcon = true,
  size = "md",
  className,
}: {
  status: RequestStatus;
  showIcon?: boolean;
  size?: "md" | "lg";
  className?: string;
}) {
  const { icon: Icon, badgeClass } = REQUEST_STATUS_STYLE[status];
  return (
    <Badge
      variant="secondary"
      size={size}
      className={cn(badgeClass, className)}
    >
      {showIcon && <Icon aria-hidden="true" />}
      {REQUEST_STATUS_LABEL[status]}
    </Badge>
  );
}
