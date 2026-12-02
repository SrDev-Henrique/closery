import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { SummaryCorrection } from "@/features/handovers/summary";
import { avatarUrl } from "@/lib/avatarUrl";
import { spDate } from "../../../test/clock";
import {
  CorrectionsTimeline,
  type TimelineCorrection,
} from "./CorrectionsTimeline";

function correction(
  overrides: Partial<TimelineCorrection> = {},
): TimelineCorrection {
  const base: SummaryCorrection = {
    id: "c-1",
    field: "item_quantity",
    itemName: "Rede de proteção",
    oldValue: "3",
    newValue: "5",
    reason: "Contagem refeita com a doca",
    correctedByName: "Ana Teste",
    correctedById: "u-ana",
    correctedAt: spDate("2026-11-21", "09:30"),
  };
  return { ...base, avatarSrc: avatarUrl("u-ana"), ...overrides };
}

describe("CorrectionsTimeline — visual do handoff", () => {
  it("o antigo vem riscado, depois a seta e o novo em peso 600", () => {
    const { container } = render(
      <CorrectionsTimeline corrections={[correction()]} />,
    );

    const row = screen.getByRole("listitem");
    const old = within(row).getByText("3");
    const next = within(row).getByText("5");
    expect(old.tagName).toBe("DEL");
    expect(old).toHaveClass("line-through", "text-muted-foreground");
    expect(next.tagName).toBe("INS");
    expect(next).toHaveClass("font-semibold", "no-underline");
    expect(
      old.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    const arrow = container.querySelector("li svg");
    expect(arrow).toHaveAttribute("aria-hidden", "true");
  });

  it("o marcador é o avatar de 36 de quem corrigiu, inclinado −3°", () => {
    render(<CorrectionsTimeline corrections={[correction()]} />);

    const avatar = document.querySelector<HTMLElement>(
      '[data-slot="user-avatar"]',
    );
    expect(avatar).not.toBeNull();
    expect(avatar?.style.transform).toBe("rotate(-3deg)");
    expect(avatar?.querySelector("img")).toHaveAttribute(
      "src",
      "/api/avatar/v1/u-ana",
    );
  });

  it("sem avatar (pessoa sem id ou entrada antiga): a moldura neutra de sempre, nunca um avatar vazio", () => {
    render(
      <CorrectionsTimeline corrections={[correction({ avatarSrc: null })]} />,
    );

    expect(document.querySelector('[data-slot="user-avatar"]')).toBeNull();
    expect(
      document.querySelector('[data-slot="timeline-marker-fallback"]'),
    ).toHaveClass("size-9", "rounded-[12px]", "bg-frame");
  });

  it("sem a prop avatarSrc também usa a moldura neutra (o tipo a deixa opcional)", () => {
    const { avatarSrc: _unused, ...withoutAvatar } = correction();
    render(<CorrectionsTimeline corrections={[withoutAvatar]} />);

    expect(
      document.querySelector('[data-slot="timeline-marker-fallback"]'),
    ).not.toBeNull();
  });

  it("o rótulo é Satoshi 700 16 e a linha do autor, mono 12", () => {
    render(<CorrectionsTimeline corrections={[correction()]} />);

    expect(screen.getByText("Rede de proteção: quantidade")).toHaveClass(
      "font-heading",
      "text-[16px]",
      "font-bold",
    );
    expect(screen.getByText("Ana Teste · 21/11/2026, 09:30")).toHaveClass(
      "font-mono",
      "text-[12px]",
      "text-muted-foreground",
    );
  });
});

describe("CorrectionsTimeline", () => {
  it("mostra campo, antigo → novo, motivo, quem e quando", () => {
    render(<CorrectionsTimeline corrections={[correction()]} />);

    const row = screen.getByRole("listitem");
    expect(
      within(row).getByText("Rede de proteção: quantidade"),
    ).toBeInTheDocument();
    expect(within(row).getByText("3")).toBeInTheDocument();
    expect(within(row).getByText("5")).toBeInTheDocument();
    expect(
      within(row).getByText("Motivo: Contagem refeita com a doca"),
    ).toBeInTheDocument();
    expect(
      within(row).getByText("Ana Teste · 21/11/2026, 09:30"),
    ).toBeInTheDocument();
  });

  it("valor vazio aparece como (vazio)", () => {
    render(
      <CorrectionsTimeline
        corrections={[
          correction({
            field: "occurrences_text",
            itemName: null,
            oldValue: "",
            newValue: "Rampa parada por 40 minutos por causa do vento.",
          }),
        ]}
      />,
    );

    expect(screen.getByText("Ocorrências do turno")).toBeInTheDocument();
    expect(screen.getByText("(vazio)")).toHaveClass("line-through");
    expect(
      screen.getByText("Rampa parada por 40 minutos por causa do vento."),
    ).toBeInTheDocument();
  });

  it("texto de várias linhas mantém as quebras nos dois lados (pre-wrap) e quebra palavra longa", () => {
    render(
      <CorrectionsTimeline
        corrections={[
          correction({
            field: "next_shift_text",
            itemName: null,
            oldValue:
              "Conferir as capas da posição 6.\nRepor stretch no box 2.",
            newValue: "Conferir as capas da posição 6.",
          }),
        ]}
      />,
    );

    const old = screen.getByText(/Repor stretch no box 2\./);
    expect(old).toHaveClass("whitespace-pre-wrap", "break-words");
    expect(old.textContent).toBe(
      "Conferir as capas da posição 6.\nRepor stretch no box 2.",
    );
  });

  it("usa o rótulo do texto do próximo turno e o da observação do item", () => {
    render(
      <CorrectionsTimeline
        corrections={[
          correction({
            id: "c-2",
            field: "next_shift_text",
            itemName: null,
            oldValue: "a",
            newValue: "b",
          }),
          correction({
            id: "c-3",
            field: "item_note",
            oldValue: "",
            newValue: "Uma com defeito",
          }),
        ]}
      />,
    );

    expect(screen.getByText("Fica para o próximo turno")).toBeInTheDocument();
    expect(
      screen.getByText("Rede de proteção: observação"),
    ).toBeInTheDocument();
  });

  it("é uma lista ordenada e mantém a ordem recebida", () => {
    render(
      <CorrectionsTimeline
        corrections={[
          correction({ id: "c-1", reason: "Primeira" }),
          correction({ id: "c-2", reason: "Segunda" }),
        ]}
      />,
    );

    const reasons = screen
      .getAllByRole("listitem")
      .map((row) => within(row).getByText(/^Motivo: /).textContent);
    expect(reasons).toEqual(["Motivo: Primeira", "Motivo: Segunda"]);
    expect(screen.getByRole("list").tagName).toBe("OL");
  });

  it("não escreve nada sem correções", () => {
    const { container } = render(<CorrectionsTimeline corrections={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});
