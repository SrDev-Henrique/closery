import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HandoverStatusBlock, STATUS_TONE } from "./HandoverStatusBlock";

describe("STATUS_TONE", () => {
  it("o pendente é o neutro sobre a cor do setor e o confirmado é o verde", () => {
    expect(STATUS_TONE.pending.className.split(/\s+/).sort()).toEqual([
      "bg-on-pastel/10",
      "text-on-pastel",
    ]);
    expect(STATUS_TONE.confirmed.className.split(/\s+/).sort()).toEqual([
      "bg-on-pastel-success-soft",
      "text-on-pastel-success",
    ]);
  });

  it("cada tom tem um ícone", () => {
    // `toEqual(expect.arrayContaining)`: a Task 15 acrescenta o tom `unconfirmed` sem quebrar este teste.
    expect(Object.keys(STATUS_TONE)).toEqual(
      expect.arrayContaining(["confirmed", "pending"]),
    );
    expect(STATUS_TONE.pending.Icon).toBeTruthy();
    expect(STATUS_TONE.confirmed.Icon).toBeTruthy();
  });
});

describe("HandoverStatusBlock", () => {
  it("é um parágrafo de largura inteira, raio 22, padding 18/22, Satoshi 700/16", () => {
    render(
      <HandoverStatusBlock tone="pending">
        Aguardando recebimento
      </HandoverStatusBlock>,
    );
    const block = screen.getByText("Aguardando recebimento");
    expect(block.tagName).toBe("P");
    expect(block).toHaveClass(
      "flex",
      "items-center",
      "gap-2.5",
      "self-stretch",
      "rounded-[22px]",
      "px-[22px]",
      "py-[18px]",
      "font-heading",
      "text-base",
      "leading-[normal]",
      "font-bold",
    );
  });

  it("o tom pendente usa o fundo e a tinta do STATUS_TONE", () => {
    render(
      <HandoverStatusBlock tone="pending">
        Aguardando recebimento
      </HandoverStatusBlock>,
    );
    expect(screen.getByText("Aguardando recebimento")).toHaveClass(
      "bg-on-pastel/10",
      "text-on-pastel",
    );
  });

  it("o tom confirmado usa o verde", () => {
    render(
      <HandoverStatusBlock tone="confirmed">Confirmada</HandoverStatusBlock>,
    );
    expect(screen.getByText("Confirmada")).toHaveClass(
      "bg-on-pastel-success-soft",
      "text-on-pastel-success",
    );
  });

  it("o ícone é decorativo, de 18px e traço 2.2", () => {
    render(
      <HandoverStatusBlock tone="confirmed">Confirmada</HandoverStatusBlock>,
    );
    const icon = screen.getByText("Confirmada").querySelector("svg");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toHaveAttribute("stroke-width", "2.2");
    expect(icon).toHaveClass("size-[18px]", "shrink-0");
  });

  it("className de quem usa vence o da base (twMerge)", () => {
    render(
      <HandoverStatusBlock tone="pending" className="self-start mt-2">
        Aguardando recebimento
      </HandoverStatusBlock>,
    );
    const block = screen.getByText("Aguardando recebimento");
    expect(block).toHaveClass("self-start", "mt-2");
    expect(block).not.toHaveClass("self-stretch");
  });

  it("texto longo passa inteiro, sem truncar", () => {
    const long = `Confirmada por ${"Nome muito comprido ".repeat(10)}`.trim();
    render(<HandoverStatusBlock tone="confirmed">{long}</HandoverStatusBlock>);
    const block = screen.getByText(long);
    expect(block).not.toHaveClass("truncate");
    expect(block).toHaveTextContent(long);
  });
});

describe("HandoverStatusBlock — não confirmada (PD-E9)", () => {
  it("usa o fundo e a tinta fixos do aviso e o TriangleAlert, com o texto", () => {
    const { container } = render(
      <HandoverStatusBlock tone="unconfirmed">
        Não confirmada
      </HandoverStatusBlock>,
    );

    const block = screen.getByText("Não confirmada");
    expect(block.tagName).toBe("P");
    expect(block).toHaveClass(
      "bg-on-pastel-warning-soft",
      "text-on-pastel-warning",
    );
    const icon = container.querySelector("svg");
    expect(icon).not.toBeNull();
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });

  it("o tom não usa o --warning do tema (ele muda no escuro; o aviso é fixo nos cinco pastéis)", () => {
    expect(STATUS_TONE.unconfirmed.className).not.toMatch(
      /(?:^|\s)(?:bg|text)-warning(?:-foreground)?(?:\s|$)/,
    );
  });

  it("os três tons existem, cada um com classe e ícone", () => {
    expect(Object.keys(STATUS_TONE).sort()).toEqual([
      "confirmed",
      "pending",
      "unconfirmed",
    ]);
    for (const tone of Object.values(STATUS_TONE)) {
      expect(tone.className).not.toBe("");
      expect(tone.Icon).toBeTruthy();
    }
  });
});
