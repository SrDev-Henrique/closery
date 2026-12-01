import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { HistoryRow } from "@/features/handovers/history";
import { spDate } from "../../../test/clock";
import { HistoryDayGroup } from "./HistoryDayGroup";

function row(key: string): HistoryRow {
  return {
    key,
    operationalDate: "2026-11-21",
    shiftId: "shift",
    shiftName: "Manhã",
    sectorId: "sector",
    sectorName: "ULD",
    sectorColor: "lilac",
    shiftStartsAt: "06:00",
    shiftEndsAt: "14:00",
    handoverId: "handover",
    deliveredById: "ana",
    situation: "confirmed",
    corrected: false,
    hasDraft: false,
    deliveredByName: "Ana Teste",
    deliveredAt: spDate("2026-11-21", "14:05"),
    draftSavedAt: null,
    draftSavedByName: null,
    draftSavedById: null,
    confirmedByName: "Bia Teste",
    confirmedAt: spDate("2026-11-21", "14:20"),
  };
}

describe("HistoryDayGroup", () => {
  it("mostra rótulo e data e empilha as linhas num card", () => {
    const { container } = render(
      <HistoryDayGroup
        group={{
          key: "2026-11-21",
          label: "Hoje",
          date: "21/11/2026",
          rows: [row("a"), row("b")],
        }}
        showSector={false}
        sectorParam={null}
        minDate="2026-10-21"
      />,
    );
    expect(screen.getByRole("heading", { name: "Hoje" })).toBeInTheDocument();
    expect(screen.getByText("21/11/2026")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    const list = container.querySelector("ul");
    expect(list).toHaveClass("rounded-[28px]", "bg-card");
    const items = container.querySelectorAll("li");
    expect(items[0]?.className).toContain("first:border-t-0");
    expect(items[1]?.className).toContain("border-t");
  });
  it("a data do grupo usa Geist Mono 13 em peso 500", () => {
    render(
      <HistoryDayGroup
        group={{
          key: "2026-11-21",
          label: "Hoje",
          date: "21/11/2026",
          rows: [row("a")],
        }}
        showSector={false}
        sectorParam={null}
        minDate="2026-10-21"
      />,
    );
    expect(screen.getByText("21/11/2026")).toHaveClass(
      "font-mono",
      "text-[13px]",
      "leading-[normal]",
      "font-medium",
    );
  });
});
