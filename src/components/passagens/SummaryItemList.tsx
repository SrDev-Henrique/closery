import { useId } from "react";

import { formatQuantity } from "@/features/handovers/quantity";
import type { SummaryItem } from "@/features/handovers/summary";

export function SummaryItemList({
  title,
  items,
}: {
  title: string;
  items: readonly SummaryItem[];
}) {
  const headingId = useId();
  if (items.length === 0) return null;

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-3 rounded-[32px] bg-card px-8 pt-7 pb-3 max-md:px-5.5 max-md:pt-5.5 max-md:pb-2"
    >
      <h2
        id={headingId}
        className="font-heading text-[20px] leading-[normal] font-bold"
      >
        {title}
      </h2>
      <ul className="flex flex-col">
        {items.map((line) => (
          <li
            key={line.itemId}
            className="flex items-center justify-between gap-4 border-t py-3.5"
          >
            <div className="flex min-w-0 flex-col gap-0.75">
              <span className="font-heading text-[16px] leading-[1.3] font-bold">
                {line.name}
              </span>
              {line.note && (
                <span className="text-[13.5px] leading-[normal] text-muted-foreground">
                  {line.note}
                </span>
              )}
            </div>
            <span className="flex flex-none items-baseline gap-1.5 text-right tabular-nums">
              <span className="font-heading text-[24px] leading-[normal] font-black tabular-nums">
                {formatQuantity(line.quantity)}
              </span>{" "}
              <span className="text-[14px] text-muted-foreground">
                {line.unit}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
