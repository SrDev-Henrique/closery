import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { REQUEST_STATUSES } from "@/lib/requestStatuses";

import { StatusCircle } from "./StatusCircle";
import { REQUEST_STATUS_STYLE } from "./statusStyle";

function circleOf(container: HTMLElement): HTMLElement {
  const circle = container.firstElementChild;
  if (!(circle instanceof HTMLElement)) throw new Error("sem círculo");
  return circle;
}

describe("StatusCircle: tamanho", () => {
  it("sem props é o de hoje: 24, ícone de 14, neutro accent", () => {
    const { container } = render(<StatusCircle status="requested" />);
    const circle = circleOf(container);
    expect(circle).toHaveClass("size-6", "rounded-full", "bg-accent");
    expect(circle.querySelector("svg")).toHaveClass("size-3.5");
  });

  it("28 (coluna do Quadro): círculo de 28 que não encolhe, ícone de 15", () => {
    const { container } = render(
      <StatusCircle status="in_transit" size={28} />,
    );
    const circle = circleOf(container);
    expect(circle).toHaveClass("size-7", "shrink-0", "rounded-full");
    expect(circle).not.toHaveClass("size-6");
    expect(circle.querySelector("svg")).toHaveClass("size-[15px]");
    expect(circle.querySelector("svg")).not.toHaveClass("size-3.5");
  });

  it("30 (grupo da Lista): círculo de 30 que não encolhe, ícone de 15", () => {
    const { container } = render(<StatusCircle status="delivered" size={30} />);
    const circle = circleOf(container);
    expect(circle).toHaveClass("size-[30px]", "shrink-0");
    expect(circle).not.toHaveClass("size-6", "size-7");
    expect(circle.querySelector("svg")).toHaveClass("size-[15px]");
  });

  it("o ícone continua decorativo em todos os tamanhos", () => {
    for (const size of [24, 28, 30] as const) {
      const { container, unmount } = render(
        <StatusCircle status="cancelled" size={size} />,
      );
      expect(circleOf(container).querySelector("svg")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
      unmount();
    }
  });

  it("className do chamador entra por último e não tira o tamanho", () => {
    const { container } = render(
      <StatusCircle status="requested" size={28} className="mt-0.5" />,
    );
    expect(circleOf(container)).toHaveClass("size-7", "mt-0.5");
  });
});

describe("StatusCircle: neutro", () => {
  it("accent (padrão): a Solicitada fica em bg-accent, nunca em bg-card", () => {
    const { container } = render(<StatusCircle status="requested" size={28} />);
    expect(circleOf(container)).toHaveClass("bg-accent", "text-foreground");
    expect(circleOf(container)).not.toHaveClass("bg-card");
  });

  it("card: a Solicitada troca bg-accent por bg-card e mantém a tinta", () => {
    const { container } = render(
      <StatusCircle status="requested" size={28} neutral="card" />,
    );
    const circle = circleOf(container);
    expect(circle).toHaveClass("bg-card", "text-foreground");
    expect(circle).not.toHaveClass("bg-accent");
  });

  it.each([
    "in_transit",
    "delivered",
    "cancelled",
  ] as const)("card não mexe em %s (só o neutro da Solicitada)", (status) => {
    const plain = render(<StatusCircle status={status} />);
    const plainClass = circleOf(plain.container).className;
    plain.unmount();
    const card = render(<StatusCircle status={status} neutral="card" />);
    expect(circleOf(card.container).className).toBe(plainClass);
    expect(circleOf(card.container)).toHaveClass(
      ...REQUEST_STATUS_STYLE[status].badgeClass.split(" "),
    );
  });

  it("nenhum status, em nenhum neutro, usa cor crua do Tailwind nem hex", () => {
    for (const status of REQUEST_STATUSES) {
      for (const neutral of ["accent", "card"] as const) {
        const { container, unmount } = render(
          <StatusCircle status={status} size={30} neutral={neutral} />,
        );
        expect(container.innerHTML).not.toMatch(
          /\b(?:bg|text|border)-(?:red|green|blue|yellow|amber|orange|gray|slate|zinc)-\d+/,
        );
        expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
        unmount();
      }
    }
  });
});
