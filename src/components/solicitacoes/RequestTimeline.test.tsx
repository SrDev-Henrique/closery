import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TimelineStep } from "@/components/app-shell/TimelineStep";
import type { RequestTimelineEntry } from "@/features/requests/types";
import { RequestTimeline } from "./RequestTimeline";

function entry(
  overrides: Partial<RequestTimelineEntry> & Pick<RequestTimelineEntry, "id">,
): RequestTimelineEntry {
  return {
    kind: "moved",
    from: "requested",
    to: "in_transit",
    byName: "Ana Teste",
    at: new Date("2026-11-20T12:00:00Z"),
    reason: null,
    ...overrides,
  };
}

const LAYOUTS = ["page", "sheet"] as const;

const lineOf = (item: HTMLElement) =>
  item.querySelector('[data-slot="timeline-line"]');
const circleOf = (item: HTMLElement) =>
  item.querySelector<HTMLElement>('[class*="rounded-full"]');
const contentOf = (item: HTMLElement) => item.lastElementChild as HTMLElement;

describe("RequestTimeline", () => {
  it.each(
    LAYOUTS,
  )("%s: mostra as quatro frases, na ordem recebida", (layout) => {
    render(
      <RequestTimeline
        layout={layout}
        entries={[
          entry({ id: "1", kind: "created", from: null, to: "requested" }),
          entry({
            id: "2",
            kind: "moved",
            to: "in_transit",
            byName: "Bruno Teste",
          }),
          entry({
            id: "3",
            kind: "cancelled",
            to: "cancelled",
            reason: "Pedido duplicado",
          }),
          entry({
            id: "4",
            kind: "reopened",
            from: "cancelled",
            to: "requested",
          }),
        ]}
      />,
    );

    expect(
      screen
        .getAllByRole("listitem")
        .map((item) => item.querySelector("p")?.textContent),
    ).toEqual([
      "Criada por Ana Teste",
      "Bruno Teste moveu para Em separação / Trânsito",
      "Ana Teste cancelou",
      "Ana Teste reabriu como Solicitada",
    ]);
  });

  it.each(
    LAYOUTS,
  )("%s: mostra data e hora de São Paulo num <time>", (layout) => {
    render(<RequestTimeline layout={layout} entries={[entry({ id: "1" })]} />);

    const time = screen.getByText(
      layout === "page" ? "20/11/2026 às 09:00" : "20/11/2026, 09:00",
    );
    expect(time.tagName).toBe("TIME");
    expect(time).toHaveAttribute("datetime", "2026-11-20T12:00:00.000Z");
    expect(time).toHaveClass("font-mono", "text-xs", "leading-[normal]");
  });

  it.each(
    LAYOUTS,
  )("%s: o motivo do cancelamento aparece junto do 'cancelou', num nó só", (layout) => {
    render(
      <RequestTimeline
        layout={layout}
        entries={[
          entry({
            id: "1",
            kind: "cancelled",
            to: "cancelled",
            reason: "Pedido duplicado",
          }),
        ]}
      />,
    );

    const item = screen.getByRole("listitem");
    expect(within(item).getByText("Ana Teste cancelou")).toBeInTheDocument();
    expect(
      within(item).getByText("Motivo: Pedido duplicado"),
    ).toBeInTheDocument();
  });

  it.each(LAYOUTS)("%s: sem motivo não há linha de motivo", (layout) => {
    render(<RequestTimeline layout={layout} entries={[entry({ id: "1" })]} />);

    expect(screen.queryByText(/^Motivo:/)).toBeNull();
  });

  it.each(
    LAYOUTS,
  )("%s: cada evento usa o ícone do status de destino (não só cor)", (layout) => {
    render(
      <RequestTimeline
        layout={layout}
        entries={[
          entry({ id: "1", to: "delivered" }),
          entry({ id: "2", to: "cancelled", kind: "cancelled" }),
        ]}
      />,
    );

    for (const item of screen.getAllByRole("listitem")) {
      expect(circleOf(item)?.querySelector("svg")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
    }
  });

  it("página: o círculo é o StatusCircle de 30, na cor do destino", () => {
    render(
      <RequestTimeline
        layout="page"
        entries={[entry({ id: "1", to: "delivered" })]}
      />,
    );

    expect(circleOf(screen.getByRole("listitem"))).toHaveClass(
      "size-[30px]",
      "shrink-0",
      "flex",
      "items-center",
      "justify-center",
      "rounded-full",
      "bg-success",
    );
  });

  it("preview: o círculo é o StatusCircle de 28", () => {
    render(
      <RequestTimeline
        layout="sheet"
        entries={[entry({ id: "1", to: "delivered" })]}
      />,
    );

    const circle = circleOf(screen.getByRole("listitem"));
    expect(circle).toHaveClass("size-7", "shrink-0", "bg-success");
    expect(circle).not.toHaveClass("size-[30px]");
  });

  it.each(
    LAYOUTS,
  )("%s: o círculo da Solicitada é o neutro `accent`, nunca o `card`", (layout) => {
    render(
      <RequestTimeline
        layout={layout}
        entries={[
          entry({ id: "1", kind: "created", from: null, to: "requested" }),
        ]}
      />,
    );

    const circle = circleOf(screen.getByRole("listitem"));
    expect(circle).toHaveClass("bg-accent");
    expect(circle).not.toHaveClass("bg-card");
  });

  it.each(
    LAYOUTS,
  )("%s: a linha vai até o último passo, e só ele não a tem", (layout) => {
    render(
      <RequestTimeline
        layout={layout}
        entries={[entry({ id: "1" }), entry({ id: "2" }), entry({ id: "3" })]}
      />,
    );

    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => lineOf(item) !== null)).toEqual([
      true,
      true,
      false,
    ]);
    expect(lineOf(items[0] as HTMLElement)).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it.each(
    LAYOUTS,
  )("%s: uma entrada só é o último passo e não tem linha", (layout) => {
    render(<RequestTimeline layout={layout} entries={[entry({ id: "1" })]} />);

    expect(lineOf(screen.getByRole("listitem"))).toBeNull();
  });

  it("o espaçamento de cada pele vem do TimelineStep: o da página e o do preview diferem entre si e do padrão", () => {
    const { unmount: unmountPage } = render(
      <RequestTimeline layout="page" entries={[entry({ id: "1" })]} />,
    );
    const page = contentOf(screen.getByRole("listitem")).className;
    unmountPage();
    const { unmount: unmountSheet } = render(
      <RequestTimeline layout="sheet" entries={[entry({ id: "1" })]} />,
    );
    const sheet = contentOf(screen.getByRole("listitem")).className;
    unmountSheet();
    render(
      <ol>
        <TimelineStep marker={<span />}>Padrão</TimelineStep>
      </ol>,
    );
    const standard = contentOf(screen.getByRole("listitem")).className;

    expect(page).not.toBe(sheet);
    expect(page).not.toBe(standard);
    expect(sheet).not.toBe(standard);
  });

  it("página: frase de 15, motivo em bloco `accent` de raio 14", () => {
    render(
      <RequestTimeline
        layout="page"
        entries={[
          entry({
            id: "1",
            kind: "cancelled",
            to: "cancelled",
            reason: "Pedido duplicado",
          }),
        ]}
      />,
    );

    const item = screen.getByRole("listitem");
    expect(within(item).getByText("Ana Teste cancelou")).toHaveClass(
      "text-[15px]",
      "font-semibold",
    );
    expect(within(item).getByText("Motivo: Pedido duplicado")).toHaveClass(
      "bg-accent",
      "rounded-[14px]",
      "px-3",
      "py-2.5",
      "mt-1.5",
      "whitespace-pre-wrap",
      "text-muted-foreground",
    );
  });

  it("preview: frase de 14,5 e o motivo é só texto, sem bloco", () => {
    render(
      <RequestTimeline
        layout="sheet"
        entries={[
          entry({
            id: "1",
            kind: "cancelled",
            to: "cancelled",
            reason: "Pedido duplicado",
          }),
        ]}
      />,
    );

    const item = screen.getByRole("listitem");
    expect(within(item).getByText("Ana Teste cancelou")).toHaveClass(
      "text-[14.5px]",
      "font-semibold",
    );
    const reason = within(item).getByText("Motivo: Pedido duplicado");
    expect(reason).toHaveClass(
      "mt-1",
      "whitespace-pre-wrap",
      "text-muted-foreground",
    );
    expect(reason).not.toHaveClass("bg-accent");
    expect(reason).not.toHaveClass("rounded-[14px]");
  });

  it.each(
    LAYOUTS,
  )("%s: motivo de 500 caracteres sem espaço e nome longo quebram dentro da coluna", (layout) => {
    const reason = "x".repeat(500);
    render(
      <RequestTimeline
        layout={layout}
        entries={[
          entry({
            id: "1",
            kind: "cancelled",
            to: "cancelled",
            byName: "Diego Teste ".repeat(12).trim(),
            reason,
          }),
        ]}
      />,
    );

    const item = screen.getByRole("listitem");
    expect(within(item).getByText(`Motivo: ${reason}`)).toHaveClass(
      "break-words",
      "whitespace-pre-wrap",
    );
    expect(item.querySelector("p")).toHaveClass("break-words");
  });

  it.each(LAYOUTS)("%s: sem eventos a lista fica vazia", (layout) => {
    render(<RequestTimeline layout={layout} entries={[]} />);

    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });

  it.each(
    LAYOUTS,
  )("%s: 200 eventos (o limite) viram 200 passos e 199 linhas", (layout) => {
    const entries = Array.from({ length: 200 }, (_, index) =>
      entry({
        id: `e${index}`,
        byName: index % 2 ? "Bruno Teste" : "Ana Teste",
      }),
    );
    render(<RequestTimeline layout={layout} entries={entries} />);

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(200);
    expect(
      document.querySelectorAll('[data-slot="timeline-line"]'),
    ).toHaveLength(199);
    expect(lineOf(items[199] as HTMLElement)).toBeNull();
    expect(items[0]).toHaveTextContent("Ana Teste moveu para");
  });
});
