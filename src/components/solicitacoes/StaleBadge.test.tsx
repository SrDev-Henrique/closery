import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StaleBadge } from "./StaleBadge";

describe("StaleBadge", () => {
  it("plural: 'Parada há 5 dias', com ícone e a cor do token warning", () => {
    const { container } = render(<StaleBadge days={5} />);

    const badge = screen.getByText("Parada há 5 dias");
    expect(badge).toHaveClass("bg-warning", "text-warning-foreground");
    const icon = container.querySelector("svg");
    expect(icon).not.toBeNull();
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });

  it("showIcon={false} mostra só o texto (linhas do Início), com a mesma cor", () => {
    const { container } = render(<StaleBadge days={4} showIcon={false} />);

    expect(screen.getByText("Parada há 4 dias")).toHaveClass(
      "bg-warning",
      "text-warning-foreground",
    );
    expect(container.querySelector("svg")).toBeNull();
  });

  it("é pílula de 24px e nunca quebra linha", () => {
    render(<StaleBadge days={12} />);

    expect(screen.getByText("Parada há 12 dias")).toHaveClass(
      "h-6",
      "rounded-full",
      "whitespace-nowrap",
    );
  });

  it("repassa className ao selo (o cartão do Quadro usa pl-[9px] para igualar o protótipo)", () => {
    render(<StaleBadge days={3} size="lg" className="pl-[9px]" />);

    expect(screen.getByText("Parada há 3 dias")).toHaveClass("pl-[9px]");
  });

  it("singular: 'Parada há 1 dia'", () => {
    render(<StaleBadge days={1} />);

    expect(screen.getByText("Parada há 1 dia")).toBeInTheDocument();
  });

  it("zero dias (parada por horas, ainda no 1º dia completo): 'Parada há 0 dias'", () => {
    render(<StaleBadge days={0} />);

    expect(screen.getByText("Parada há 0 dias")).toBeInTheDocument();
  });

  it("usa só tokens de cor", () => {
    const { container } = render(<StaleBadge days={3} />);

    expect(container.innerHTML).not.toMatch(
      /\b(?:bg|text|border)-(?:red|green|blue|yellow|amber|orange|gray|slate|zinc)-\d+/,
    );
    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it("sem size é o de hoje: pílula de 24 (md)", () => {
    render(<StaleBadge days={5} />);

    const badge = screen.getByText("Parada há 5 dias");
    expect(badge).toHaveClass("h-6");
    expect(badge).not.toHaveClass("h-[26px]");
  });

  it('size="lg" é a pílula de 26, com a mesma cor warning e o ícone', () => {
    const { container } = render(<StaleBadge days={5} size="lg" />);

    const badge = screen.getByText("Parada há 5 dias");
    expect(badge).toHaveClass(
      "h-[26px]",
      "whitespace-nowrap",
      "bg-warning",
      "text-warning-foreground",
    );
    expect(badge).not.toHaveClass("h-6");
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it('size="lg" mantém o singular e o zero', () => {
    const { unmount } = render(<StaleBadge days={1} size="lg" />);
    expect(screen.getByText("Parada há 1 dia")).toHaveClass("h-[26px]");
    unmount();
    render(<StaleBadge days={0} size="lg" />);
    expect(screen.getByText("Parada há 0 dias")).toHaveClass("h-[26px]");
  });
});
