import { render, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it } from "vitest";

import { RequestPageHeader } from "./RequestPageHeader";

type Props = ComponentProps<typeof RequestPageHeader>;

const BASE: Props = {
  backHref: "/solicitacoes",
  status: "in_transit",
  stale: false,
  daysInStatus: 2,
  title: "Solicitação para Doca 3",
  description: "Rolos para a doca",
  readOnly: false,
};

function renderHeader(overrides: Partial<Props> = {}) {
  return render(<RequestPageHeader {...BASE} {...overrides} />);
}

describe("RequestPageHeader", () => {
  it("o 'Ver todas as solicitações' é uma pílula de 44 com a seta decorativa, no href recebido", () => {
    renderHeader({ backHref: "/solicitacoes?setor=setor-1" });

    const link = screen.getByRole("link", {
      name: "Ver todas as solicitações",
    });
    expect(link).toHaveAttribute("href", "/solicitacoes?setor=setor-1");
    expect(link).toHaveClass(
      "h-11",
      "w-fit",
      "rounded-full",
      "bg-card",
      "pl-3",
    );
    expect(link).not.toHaveClass("underline");
    expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("o href sem setor (operador) é a lista pura", () => {
    renderHeader();

    expect(
      screen.getByRole("link", { name: "Ver todas as solicitações" }),
    ).toHaveAttribute("href", "/solicitacoes");
  });

  it("a ordem do DOM é o link, a linha de status, o h1 e a descrição", () => {
    renderHeader();

    const link = screen.getByRole("link", {
      name: "Ver todas as solicitações",
    });
    const badge = screen.getByText("Em separação / Trânsito");
    const h1 = screen.getByRole("heading", { level: 1 });
    const description = screen.getByText("Rolos para a doca");
    const follows = (a: Element, b: Element) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

    expect(follows(link, badge)).toBe(true);
    expect(follows(badge, h1)).toBe(true);
    expect(follows(h1, description)).toBe(true);
  });

  it("o cabeçalho tem o padding 20 0 36 (8 0 24 no celular) e gap 18 até o bloco", () => {
    const { container } = renderHeader();

    const header = container.querySelector('[data-slot="request-page-header"]');
    expect(header?.tagName).toBe("HEADER");
    expect(header).toHaveClass(
      "flex",
      "flex-col",
      "gap-[18px]",
      "pt-5",
      "pb-9",
      "max-md:pt-2",
      "max-md:pb-6",
    );
  });

  it("a linha de status, o h1 e a descrição ficam num bloco de 880 com gap 14", () => {
    renderHeader();

    const block = screen.getByRole("heading", { level: 1 }).parentElement;
    expect(block).toHaveClass("max-w-[880px]", "flex", "flex-col", "gap-3.5");
    expect(screen.getByText("Rolos para a doca").parentElement).toBe(block);
    expect(
      screen.getByText("Em separação / Trânsito").parentElement?.parentElement,
    ).toBe(block);
  });

  it.each([
    ["requested", "Solicitada"],
    ["in_transit", "Em separação / Trânsito"],
    ["delivered", "Entregue"],
    ["cancelled", "Cancelada"],
  ] as const)("o selo de %s é o de 30, com o rótulo inteiro num nó e o ícone decorativo", (status, label) => {
    const { container } = renderHeader({ status });

    const badge = screen.getByText(label);
    expect(badge).toHaveClass("h-[30px]", "rounded-full", "whitespace-nowrap");
    expect(
      badge.querySelector("svg") ?? container.querySelector("svg"),
    ).toHaveAttribute("aria-hidden", "true");
  });

  it("sem parada não há o selo de parada", () => {
    renderHeader({ stale: false, daysInStatus: 9 });

    expect(screen.queryByText(/Parada há/)).toBeNull();
  });

  it("parada: o selo de 30 em warning com os dias, depois do selo do status", () => {
    renderHeader({ stale: true, daysInStatus: 5 });

    const stale = screen.getByText("Parada há 5 dias");
    expect(stale).toHaveClass(
      "h-[30px]",
      "bg-warning",
      "text-warning-foreground",
    );
    expect(
      screen
        .getByText("Em separação / Trânsito")
        .compareDocumentPosition(stale) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("parada há 1 dia usa o singular", () => {
    renderHeader({ stale: true, daysInStatus: 1 });

    expect(screen.getByText("Parada há 1 dia")).toBeInTheDocument();
  });

  it.each([
    [0, "Mudou hoje"],
    [1, "1 dia neste status"],
    [2, "2 dias neste status"],
    [365, "365 dias neste status"],
  ] as const)("com %i dias no status a linha diz %s, em Geist Mono 13 e muted", (days, text) => {
    renderHeader({ daysInStatus: days });

    const age = screen.getByText(text);
    expect(age).toHaveClass(
      "font-mono",
      "text-[13px]",
      "font-medium",
      "text-muted-foreground",
    );
    // Na mesma linha (que quebra a 390) do selo.
    expect(age.parentElement).toBe(
      screen.getByText("Em separação / Trânsito").parentElement,
    );
    expect(age.parentElement).toHaveClass("flex-wrap", "gap-1.5");
  });

  it("o h1 é o título num nó só, com 60, 48 e 36 por CSS (nunca por largura lida em JS)", () => {
    renderHeader({ title: "Solicitação para Galpão Anexo" });

    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent).toBe("Solicitação para Galpão Anexo");
    expect(h1).toHaveClass(
      "font-heading",
      "text-[60px]",
      "leading-none",
      "font-black",
      "tracking-[-0.035em]",
      "text-balance",
      "break-words",
      "max-md:text-[36px]",
      "md:@max-[900px]/main:text-[48px]",
    );
  });

  it("destino de 80 caracteres e sem espaço não estoura: o h1 quebra a palavra", () => {
    const destination = "D".repeat(80);
    renderHeader({ title: `Solicitação para ${destination}` });

    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent).toBe(`Solicitação para ${destination}`);
    expect(h1).toHaveClass("break-words");
  });

  it("a descrição mantém as quebras de linha, 18 (16,5 no celular), line-height 1,55 e text-pretty", () => {
    renderHeader({ description: "Linha 1\nLinha 2" });

    const description = screen.getByText(/Linha 1/);
    expect(description.textContent).toBe("Linha 1\nLinha 2");
    expect(description).toHaveClass(
      "text-[18px]",
      "leading-[1.55]",
      "whitespace-pre-wrap",
      "break-words",
      "text-pretty",
      "max-md:text-[16.5px]",
    );
  });

  it("descrição de 500 caracteres sem espaço fica inteira e quebra a palavra", () => {
    const description = "A".repeat(500);
    renderHeader({ description });

    const node = screen.getByText(description);
    expect(node.textContent).toHaveLength(500);
    expect(node).toHaveClass("break-words");
  });

  it("sem readOnly não há o aviso de setor inativo", () => {
    renderHeader({ readOnly: false });

    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByText("Setor inativo: só leitura.")).toBeNull();
  });

  it("readOnly mostra o aviso da D, depois da descrição, limitado a 880", () => {
    renderHeader({ readOnly: true });

    const alert = screen.getByRole("alert");
    expect(
      within(alert).getByText("Setor inativo: só leitura."),
    ).toBeInTheDocument();
    expect(
      within(alert).getByText("Peça a um administrador para reativá-lo."),
    ).toBeInTheDocument();
    expect(alert.parentElement).toHaveClass("max-w-[880px]");
    expect(
      screen.getByText("Rolos para a doca").compareDocumentPosition(alert) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("usa só tokens de cor (sem classe crua do Tailwind, hex nem rgb)", () => {
    const { container } = renderHeader({ stale: true, readOnly: true });

    expect(container.innerHTML).not.toMatch(
      /\b(?:bg|text|border)-(?:red|green|blue|yellow|amber|orange|gray|slate|zinc)-\d+/,
    );
    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(container.innerHTML).not.toMatch(/rgba?\(/);
  });
});
