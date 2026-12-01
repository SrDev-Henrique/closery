import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PeriodSegmented } from "./PeriodSegmented";

function setup() {
  render(<PeriodSegmented value="range" onPeriod={vi.fn()} />);
}

describe("PeriodSegmented", () => {
  it("não desenha as datas do Intervalo (são do DateRangeField)", () => {
    setup();
    expect(screen.queryByLabelText("De")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Até")).not.toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
  });

  it("no sheet o alvo é de 44px e o anel de foco vai na pílula, não no alvo", () => {
    render(<PeriodSegmented value="30" onPeriod={vi.fn()} variant="sheet" />);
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
