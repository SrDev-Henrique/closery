import type { HistoryDayGroup as HistoryDayGroupData } from "@/features/handovers/historyPresentation";
import { HistoryRowItem } from "./HistoryRowItem";

/** Um dia do histórico: cabeçalho com rótulo e data, e o card com as linhas daquele dia. */
export function HistoryDayGroup({
  group,
  showSector,
  sectorParam,
  minDate,
}: {
  group: HistoryDayGroupData;
  showSector: boolean;
  sectorParam: string | null;
  minDate: string;
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline gap-3 px-1">
        <h2 className="font-heading text-[22px] leading-[normal] font-black tracking-[-0.02em]">
          {group.label}
        </h2>
        <span className="font-mono text-[13px] leading-[normal] font-medium text-muted-foreground">
          {group.date}
        </span>
      </div>
      <ul className="flex flex-col rounded-[28px] bg-card p-1.5">
        {group.rows.map((row) => (
          <HistoryRowItem
            key={row.key}
            row={row}
            showSector={showSector}
            sectorParam={sectorParam}
            minDate={minDate}
          />
        ))}
      </ul>
    </section>
  );
}
