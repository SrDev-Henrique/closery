import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { QuantityCounter } from "./QuantityCounter";

function setup(props: { tone?: "accent" | "card"; showUnit?: boolean } = {}) {
  render(
    <TooltipProvider>
      <QuantityCounter
        label="Luva"
        unit="par"
        value={1}
        onChange={vi.fn()}
        {...props}
      />
    </TooltipProvider>,
  );
}

// A pílula é o pai do campo; o tom é o contrato de quem monta.
const pill = () =>
  screen.getByRole("textbox", { name: "Quantidade de Luva" }).parentElement;

describe("QuantityCounter: tom e unidade", () => {
  it("sem as props novas continua como antes: pílula accent e a unidade ao lado", () => {
    setup();

    expect(pill()).toHaveClass("bg-accent");
    expect(screen.getByText("par")).toBeInTheDocument();
  });

  it("tone card pinta a pílula de card", () => {
    setup({ tone: "card" });

    expect(pill()).toHaveClass("bg-card");
    expect(pill()).not.toHaveClass("bg-accent");
  });

  it("showUnit false não mostra a unidade e mantém o nome do campo", () => {
    setup({ showUnit: false });

    expect(screen.queryByText("par")).not.toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Luva" })).toBeInTheDocument();
  });
});
