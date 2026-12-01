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

  it("no sheet o alvo é de 44px e o anel de foco vai na pílula, não no alvo", () => {
    render(
      <PeriodSegmented
        value="30"
        from=""
        to=""
        onPeriod={vi.fn()}
        onRange={vi.fn()}
        variant="sheet"
      />,
    );
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveClass(
        "-my-1",
        "h-11",
        "focus-visible:ring-0",
        "focus-visible:outline-none",
        "focus-visible:after:outline-solid",
        "focus-visible:after:outline-transparent",
      );
      expect(radio).toHaveClass(
        "after:inset-y-1",
        "after:rounded-full",
        "focus-visible:after:ring-2",
      );
    }
  });

  it("na barra (desktop) o anel de foco continua no próprio rádio", () => {
    setup();
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveClass("focus-visible:ring-2");
      expect(radio).not.toHaveClass("after:inset-y-1");
    }
  });

  it("cada opção centraliza o texto (o Radio da Base UI é um span)", () => {
    setup();
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveClass(
        "inline-flex",
        "items-center",
        "justify-center",
        "text-center",
      );
    }
  });
});
