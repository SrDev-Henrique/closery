import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PeriodSegmented } from "./PeriodSegmented";

function setup() {
  render(
    <PeriodSegmented
      value="range"
      from="2026-11-01"
      to="2026-11-20"
      onPeriod={vi.fn()}
      onRange={vi.fn()}
    />,
  );
}

describe("PeriodSegmented — campos de data do Intervalo", () => {
  it("as duas datas têm 16px em todos os breakpoints", () => {
    setup();
    for (const label of ["De", "Até"]) {
      const input = screen
        .getByText(label)
        .closest("label")
        ?.querySelector("input");
      expect(input).toHaveClass("text-base", "md:text-base");
      expect(input).not.toHaveClass("text-[15px]");
    }
  });

  it("o rótulo de cada data mostra o foco do campo", () => {
    setup();
    for (const label of ["De", "Até"]) {
      expect(screen.getByText(label).closest("label")).toHaveClass(
        "focus-within:ring-2",
        "focus-within:ring-ring",
      );
    }
  });
});
