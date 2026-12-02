import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PanelSection, RequestDetailBody } from "./RequestDetailBody";

function slots(overrides: { actions?: null } = {}) {
  return (
    <RequestDetailBody
      actions={
        overrides.actions === null ? null : (
          <div data-testid="actions">Mudar status</div>
        )
      }
      data={<div data-testid="data">Dados</div>}
      items={<div data-testid="items">Itens</div>}
      timeline={<div data-testid="timeline">Linha do tempo</div>}
      comments={<div data-testid="comments">Comentários</div>}
    />
  );
}

function cardOf(testId: string): HTMLElement {
  const card = screen.getByTestId(testId).closest('[data-slot="card"]');
  if (!(card instanceof HTMLElement)) throw new Error(`${testId} sem cartão`);
  return card;
}

describe("RequestDetailBody — a ordem", () => {
  it("no DOM e no foco: a coluna principal (Itens, Comentários) e depois a lateral (Mudar status, Dados, Linha do tempo)", () => {
    render(slots());

    const ids = Array.from(document.querySelectorAll("[data-testid]")).map(
      (element) => element.getAttribute("data-testid"),
    );

    expect(ids).toEqual(["items", "comments", "actions", "data", "timeline"]);
  });

  it("na tela do celular a ordem é Mudar status, Dados, Itens, Linha do tempo, Comentários (order 1 a 5 nos cartões)", () => {
    render(slots());

    expect(cardOf("actions")).toHaveClass("order-1");
    expect(cardOf("data")).toHaveClass("order-2");
    expect(cardOf("items")).toHaveClass("order-3");
    expect(cardOf("timeline")).toHaveClass("order-4");
    expect(cardOf("comments")).toHaveClass("order-5");
  });
});

describe("RequestDetailBody — os cartões", () => {
  it("cada fatia é um Card panel", () => {
    render(slots());

    for (const id of ["actions", "data", "items", "timeline", "comments"]) {
      expect(cardOf(id)).toHaveAttribute("data-variant", "panel");
      expect(cardOf(id)).toHaveClass("min-w-0");
    }
  });

  it("sem permissão de mover (actions nulo) o cartão de Mudar status não existe e os outros ficam", () => {
    render(slots({ actions: null }));

    expect(screen.queryByTestId("actions")).toBeNull();
    expect(document.querySelectorAll('[data-slot="card"]')).toHaveLength(4);
    expect(screen.getByTestId("data")).toBeInTheDocument();
  });
});

describe("RequestDetailBody — a grade e a lateral", () => {
  it("duas colunas só com 940 de área útil: 1fr e 380, alinhadas ao topo, gap 12 (16 de 860 em diante)", () => {
    render(slots());

    const body = document.querySelector('[data-slot="request-detail-body"]');
    expect(body).toHaveClass(
      "flex",
      "flex-col",
      "gap-3",
      "md:gap-4",
      "@min-[940px]/main:grid",
      "@min-[940px]/main:grid-cols-[minmax(0,1fr)_380px]",
      "@min-[940px]/main:items-start",
    );
  });

  it("os wrappers das colunas são display: contents abaixo de 940 (os cartões entram na ordem do order)", () => {
    render(slots());

    for (const slot of ["request-detail-main", "request-detail-side"]) {
      const wrapper = document.querySelector(`[data-slot="${slot}"]`);
      expect(wrapper, slot).toHaveClass("contents");
      expect(wrapper, slot).toHaveClass("@min-[940px]/main:flex");
      expect(wrapper, slot).toHaveClass("@min-[940px]/main:min-w-0");
    }
  });

  it("a lateral gruda no topo (top-6), nunca passa da janela (100dvh - 48px) e rola por dentro", () => {
    render(slots());

    const side = document.querySelector('[data-slot="request-detail-side"]');
    expect(side).toHaveClass(
      "@min-[940px]/main:sticky",
      "@min-[940px]/main:top-6",
      "@min-[940px]/main:max-h-[calc(100dvh-48px)]",
      "@min-[940px]/main:overflow-y-auto",
    );
    const main = document.querySelector('[data-slot="request-detail-main"]');
    expect(main).not.toHaveClass("@min-[940px]/main:sticky");
    expect(main?.className).not.toMatch(/overflow/);
  });

  it("nenhum id repetido (a ordem do celular não duplica o conteúdo)", () => {
    render(slots());

    const ids = Array.from(document.querySelectorAll("[id]")).map(
      (element) => element.id,
    );
    expect(new Set(ids).size).toBe(ids.length);
    expect(screen.getAllByTestId(/.+/)).toHaveLength(5);
  });

  it("não declara cor crua nem hex", () => {
    render(slots());

    expect(document.body.innerHTML).not.toMatch(
      /#[0-9a-f]{3,8}\b|\b(?:bg|text|border|ring)-(?:red|blue|green|yellow|pink|purple|gray|slate|zinc|neutral|stone|amber|orange|white|black)\b/i,
    );
  });
});

describe("PanelSection", () => {
  it("é uma região com nome pelo h2: lateral 22, principal 24", () => {
    render(
      <>
        <PanelSection id="a" title="Mudar status">
          <p>corpo</p>
        </PanelSection>
        <PanelSection id="b" title="Itens" size="main">
          <p>corpo</p>
        </PanelSection>
      </>,
    );

    const side = screen.getByRole("heading", {
      level: 2,
      name: "Mudar status",
    });
    const main = screen.getByRole("heading", { level: 2, name: "Itens" });
    expect(side).toHaveClass("text-[22px]", "font-black", "font-heading");
    expect(main).toHaveClass("text-[24px]", "font-black");
    expect(
      screen.getByRole("region", { name: "Mudar status" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Itens" })).toBeInTheDocument();
  });

  it("o aside fica na mesma linha do título, à direita, pela linha de base", () => {
    render(
      <PanelSection
        id="c"
        title="Itens"
        size="main"
        aside={<span>3 itens</span>}
      >
        <p>corpo</p>
      </PanelSection>,
    );

    const row = screen.getByRole("heading", { name: "Itens" }).parentElement;
    expect(row).toHaveClass(
      "flex",
      "items-baseline",
      "justify-between",
      "gap-3",
    );
    expect(row).toContainElement(screen.getByText("3 itens"));
  });

  it("sem aside o título é filho direto da seção e o className de quem usa vence o gap", () => {
    render(
      <PanelSection id="d" title="Linha do tempo" className="gap-4">
        <p>corpo</p>
      </PanelSection>,
    );

    const region = screen.getByRole("region", { name: "Linha do tempo" });
    expect(region).toHaveClass("gap-4");
    expect(region).not.toHaveClass("gap-3.5");
    expect(
      screen.getByRole("heading", { name: "Linha do tempo" }).parentElement,
    ).toBe(region);
  });
});
