import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { REQUEST_STATUSES } from "@/lib/requestStatuses";
import { RequestStatusBadge } from "./RequestStatusBadge";
import { REQUEST_STATUS_STYLE } from "./statusStyle";

describe("RequestStatusBadge", () => {
  it.each([
    ["requested", "Solicitada", "bg-accent", "text-foreground"],
    [
      "in_transit",
      "Em separação / Trânsito",
      "bg-info",
      "text-info-foreground",
    ],
    ["delivered", "Entregue", "bg-success", "text-success-foreground"],
    ["cancelled", "Cancelada", "bg-accent", "text-muted-foreground"],
  ] as const)("%s mostra ícone e texto e a classe do token certo", (status, text, background, foreground) => {
    const { container } = render(<RequestStatusBadge status={status} />);

    const badge = screen.getByText(text);
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveClass(background, foreground);
    // Nunca só cor: o ícone vem junto e é decorativo.
    const icon = container.querySelector("svg");
    expect(icon).not.toBeNull();
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });

  it("showIcon={false} mostra só o texto (linhas do Início), com a mesma cor", () => {
    const { container } = render(
      <RequestStatusBadge status="in_transit" showIcon={false} />,
    );

    expect(screen.getByText("Em separação / Trânsito")).toHaveClass(
      "bg-info",
      "text-info-foreground",
    );
    expect(container.querySelector("svg")).toBeNull();
  });

  it("é pílula de 24px e nunca quebra linha, mesmo com o rótulo mais longo", () => {
    render(<RequestStatusBadge status="in_transit" />);

    expect(screen.getByText("Em separação / Trânsito")).toHaveClass(
      "h-6",
      "rounded-full",
      "whitespace-nowrap",
    );
  });

  it("cada status tem um ícone diferente", () => {
    const icons = REQUEST_STATUSES.map(
      (status) => REQUEST_STATUS_STYLE[status].icon,
    );

    expect(new Set(icons).size).toBe(REQUEST_STATUSES.length);
  });

  it("o botão do status de destino usa a mesma cor do selo e o hover é brilho (SE-E20), sem trocar o fundo", () => {
    expect(REQUEST_STATUS_STYLE.requested.buttonClass).toBe(
      "bg-accent text-foreground border-transparent hover:bg-accent hover:brightness-[1.08]",
    );
    expect(REQUEST_STATUS_STYLE.in_transit.buttonClass).toBe(
      "bg-info text-info-foreground border-transparent hover:bg-info hover:brightness-[1.08]",
    );
    expect(REQUEST_STATUS_STYLE.delivered.buttonClass).toBe(
      "bg-success text-success-foreground border-transparent hover:bg-success hover:brightness-[1.08]",
    );
    expect(REQUEST_STATUS_STYLE.cancelled.buttonClass).toBe(
      "bg-accent text-muted-foreground border-transparent hover:bg-accent hover:brightness-[1.08]",
    );
    for (const status of REQUEST_STATUSES) {
      expect(
        REQUEST_STATUS_STYLE[status].buttonClass.startsWith(
          REQUEST_STATUS_STYLE[status].badgeClass,
        ),
      ).toBe(true);
    }
  });

  it("nenhum buttonClass escurece nem clareia o fundo por opacidade no hover (hover:bg-X/NN)", () => {
    for (const status of REQUEST_STATUSES) {
      const { buttonClass } = REQUEST_STATUS_STYLE[status];
      expect(buttonClass).toContain("hover:brightness-[1.08]");
      expect(buttonClass).not.toMatch(/hover:bg-[a-z-]+\/\d+/);
    }
  });

  it("nenhum status usa o fundo do próprio card (bg-muted some no tema novo, onde muted = card)", () => {
    for (const status of REQUEST_STATUSES) {
      expect(REQUEST_STATUS_STYLE[status].badgeClass).not.toMatch(
        /\bbg-(?:muted|card|background)\b/,
      );
    }
  });

  it("usa só tokens de cor (sem classe crua do Tailwind nem hex)", () => {
    for (const status of REQUEST_STATUSES) {
      const { container, unmount } = render(
        <RequestStatusBadge status={status} />,
      );
      const style = REQUEST_STATUS_STYLE[status];

      for (const text of [
        container.innerHTML,
        style.badgeClass,
        style.buttonClass,
      ]) {
        expect(text).not.toMatch(
          /\b(?:bg|text|border)-(?:red|green|blue|yellow|amber|orange|gray|slate|zinc)-\d+/,
        );
        expect(text).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      }
      unmount();
    }
  });

  it("sem size é o de hoje: pílula de 24 (md)", () => {
    render(<RequestStatusBadge status="delivered" />);

    const badge = screen.getByText("Entregue");
    expect(badge).toHaveClass("h-6");
    expect(badge).not.toHaveClass("h-[26px]");
  });

  it('size="lg" é a pílula de 26 do Quadro, da Lista e da Tabela, com a mesma cor e o ícone', () => {
    const { container } = render(
      <RequestStatusBadge status="in_transit" size="lg" />,
    );

    const badge = screen.getByText("Em separação / Trânsito");
    expect(badge).toHaveClass(
      "h-[26px]",
      "rounded-full",
      "whitespace-nowrap",
      "bg-info",
      "text-info-foreground",
    );
    expect(badge).not.toHaveClass("h-6");
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it('size="lg" com showIcon={false} mostra só o texto', () => {
    const { container } = render(
      <RequestStatusBadge status="cancelled" size="lg" showIcon={false} />,
    );

    expect(screen.getByText("Cancelada")).toHaveClass("h-[26px]");
    expect(container.querySelector("svg")).toBeNull();
  });
});
