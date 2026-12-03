import type { LucideIcon } from "lucide-react";
import Link from "next/link";

import { formatInteger } from "@/lib/numberFormat";
import { cn } from "@/lib/utils";

// A cor do círculo e do ícone: as situações usam o par do selo (`info`, `warning`, `success`);
// `neutral` é o ícone em tinta cheia e `muted` o apagado (sem passagem). `accent`, nunca `muted`:
// na paleta nova `muted` é o próprio card e o círculo sumiria. Nos dois tons neutros o círculo
// troca para `card` no hover, porque o tile fica `accent` e o círculo sumiria do mesmo jeito.
const TONE = {
  neutral:
    "bg-accent text-foreground group-hover/stat:bg-card group-focus-visible/stat:bg-card",
  info: "bg-info text-info-foreground",
  warning: "bg-warning text-warning-foreground",
  success: "bg-success text-success-foreground",
  muted:
    "bg-accent text-muted-foreground group-hover/stat:bg-card group-focus-visible/stat:bg-card",
} as const;

// `default` é o tile de Passagens (ícone no topo, número embaixo); `compact` é o de Solicitações
// (ícone grande ao lado do texto).
const SIZE = {
  default: {
    link: "min-h-33 flex-col gap-3.5 p-4.5",
    circle: "size-8.5",
    icon: "size-4",
    body: "mt-auto gap-1",
    value: "text-[40px] max-md:text-[34px]",
  },
  compact: {
    link: "min-h-24 items-center gap-4 px-5 py-4.5",
    circle: "size-11",
    icon: "size-4.75",
    body: "min-w-0 gap-[3px]",
    value: "text-[34px]",
  },
} as const;

export type StatTone = keyof typeof TONE;
export type StatSize = keyof typeof SIZE;

// Um número do dashboard: sempre um link para a lista que conta exatamente
// aquilo (D-F5-3). O nome acessível é número + rótulo + legenda.
export function StatLink({
  label,
  value,
  href,
  icon: Icon,
  caption,
  tone = "neutral",
  size = "default",
}: {
  label: string;
  value: number;
  href: string;
  icon: LucideIcon;
  caption?: string;
  tone?: StatTone;
  size?: StatSize;
}) {
  const measure = SIZE[size];
  return (
    <Link
      href={href}
      className={cn(
        "group/stat flex h-full rounded-4xl bg-card text-card-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none",
        measure.link,
      )}
    >
      <span
        className={cn(
          "grid shrink-0 place-items-center rounded-full",
          measure.circle,
          TONE[tone],
        )}
      >
        <Icon aria-hidden="true" className={cn("shrink-0", measure.icon)} />
      </span>
      <span className={cn("flex flex-col", measure.body)}>
        <span
          className={cn(
            measure.value,
            "font-heading font-black tracking-[-0.03em] tabular-nums leading-none",
          )}
        >
          {formatInteger(value)}
        </span>{" "}
        <span className="text-[14px] font-semibold leading-[1.3]">{label}</span>
        {caption && " "}
        {caption && (
          <span className="text-[12.5px] leading-[normal] text-muted-foreground">
            {caption}
          </span>
        )}
      </span>
    </Link>
  );
}
