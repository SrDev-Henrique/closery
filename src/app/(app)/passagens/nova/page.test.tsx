import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import NewHandoverPage from "./page";

// O conteúdo real é async (sessão e banco); aqui nunca resolve, então o Suspense mantém o esqueleto.
vi.mock("@/components/passagens/NewHandover", () => ({
  NewHandover: () => {
    throw new Promise(() => {});
  },
}));

function renderPage() {
  return render(<NewHandoverPage searchParams={Promise.resolve({})} />);
}

const marks = (root: ParentNode, name: string) =>
  Array.from(root.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`));

describe("/passagens/nova (esqueleto)", () => {
  it("a raiz é a coluna da tela (gap 24, como o NewHandover) e o hero tem o pt-6 da tela real", () => {
    const { container } = renderPage();

    expect(container.firstElementChild).toHaveClass(
      "flex",
      "flex-col",
      "gap-6",
    );
    expect(container.querySelector("section")).toHaveClass(
      "gap-3.5",
      "pt-6",
      "max-md:pt-3",
    );
  });

  it("o título tem a altura do h1 nos três cortes (68, 57 e 42) e a descrição, a do subtítulo (26)", () => {
    const { container } = renderPage();

    expect(marks(container, "skeleton-title")[0]).toHaveClass(
      "h-[68px]",
      "md:@max-[899px]/main:h-[57px]",
      "max-md:h-[42px]",
    );
    expect(marks(container, "skeleton-description")[0]).toHaveClass("h-[26px]");
  });

  it("não desenha o seletor de setor (o fallback não sabe o papel)", () => {
    const { container } = renderPage();

    expect(marks(container, "skeleton-picker")).toHaveLength(0);
  });

  it("usa a grade do RailLayout: o cartão do setor e dois cartões na coluna principal, dois cartões no rail", () => {
    const { container } = renderPage();

    const main = container.querySelector('[data-slot="main"]');
    expect(main).not.toBeNull();
    const sector = marks(main as HTMLElement, "skeleton-sector-card");
    expect(sector).toHaveLength(1);
    expect(sector[0]).toHaveClass(
      "h-[198px]",
      "max-md:h-[252px]",
      "rounded-[32px]",
    );
    const cards = marks(main as HTMLElement, "skeleton-card");
    expect(cards).toHaveLength(2);
    for (const card of cards) expect(card).toHaveClass("rounded-[32px]");

    const rail = container.querySelector('[data-slot="rail"]');
    expect(rail).not.toBeNull();
    const railCards = marks(rail as HTMLElement, "skeleton-rail-card");
    expect(railCards.map((card) => card.className)).toEqual([
      expect.stringContaining("h-[269px]"),
      expect.stringContaining("h-[188px]"),
    ]);
    for (const card of railCards) expect(card).toHaveClass("rounded-[28px]");
  });

  it("o cartão do setor vem antes dos outros na coluna principal", () => {
    const { container } = renderPage();

    const [sector] = marks(container, "skeleton-sector-card");
    const [firstCard] = marks(container, "skeleton-card");
    expect(
      (sector as HTMLElement).compareDocumentPosition(
        firstCard as HTMLElement,
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("não tem barra fixa (o esqueleto não sabe se há o que entregar)", () => {
    const { container } = renderPage();

    expect(container.querySelector('[data-slot="bar"]')).toBeNull();
  });
});
