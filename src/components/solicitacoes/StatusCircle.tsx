import type { RequestStatus } from "@/lib/requestStatuses";
import { cn } from "@/lib/utils";

import { REQUEST_STATUS_STYLE } from "./statusStyle";

// O círculo do status com o ícone do status (decorativo: o nome do status vem
// do texto ao lado, nunca só da cor). Server-safe, sem estado. 24 é o de hoje
// (linha do tempo e seções ainda não restilizadas); 28 e 30 são os do
// protótipo (coluna do Quadro e grupo da Lista), com o ícone de 15 e
// `shrink-0` (o círculo nunca encolhe ao lado de um título longo). Classes
// sempre inteiras no texto, para o Tailwind enxergá-las. `className` é para o
// chamador posicionar (margem).
const SIZE_CLASS = {
  24: "size-6",
  28: "size-7 shrink-0",
  30: "size-[30px] shrink-0",
} as const;

const ICON_CLASS = {
  24: "size-3.5",
  28: "size-[15px]",
  30: "size-[15px]",
} as const;

// O neutro da Solicitada sobre `--column` (Quadro) ou sobre o fundo da página
// (Lista): `bg-accent` some no tema claro (`--accent` = `--column`), então o
// círculo desses dois lugares usa `--card` e o ícone carrega o sentido (T10).
// A linha do tempo do preview fica em `accent` (ela já está sobre `card`).
const NEUTRAL_CARD_CLASS = "bg-card text-foreground";

export type StatusCircleSize = keyof typeof SIZE_CLASS;

export function StatusCircle({
  status,
  size = 24,
  neutral = "accent",
  className,
}: {
  status: RequestStatus;
  size?: StatusCircleSize;
  neutral?: "accent" | "card";
  className?: string;
}) {
  const { icon: Icon, badgeClass } = REQUEST_STATUS_STYLE[status];
  const colorClass =
    neutral === "card" && status === "requested"
      ? NEUTRAL_CARD_CLASS
      : badgeClass;
  return (
    <span
      className={cn(
        "flex items-center justify-center rounded-full",
        SIZE_CLASS[size],
        colorClass,
        className,
      )}
    >
      <Icon className={ICON_CLASS[size]} aria-hidden="true" />
    </span>
  );
}
