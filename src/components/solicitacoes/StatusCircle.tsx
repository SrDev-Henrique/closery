import type { RequestStatus } from "@/lib/requestStatuses";
import { cn } from "@/lib/utils";

import { REQUEST_STATUS_STYLE } from "./statusStyle";

// O círculo do status com o ícone do status (decorativo: o nome do status vem
// do texto ao lado, nunca só da cor). Server-safe, sem estado. Mesmo desenho que
// o RequestGroupSection e a linha do tempo tinham cada um: 24 de lado, a cor
// do selo do status. `className` é para o chamador posicionar (margem, shrink).
export function StatusCircle({
  status,
  className,
}: {
  status: RequestStatus;
  className?: string;
}) {
  const { icon: Icon, badgeClass } = REQUEST_STATUS_STYLE[status];
  return (
    <span
      className={cn(
        "flex size-6 items-center justify-center rounded-full",
        badgeClass,
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
    </span>
  );
}
