import { render, screen, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { RailLayout } from "@/components/app-shell/RailLayout";

// O jsdom não tem o CSS do Tailwind: o rail e a barra aparecem os dois. Aqui se prova a estrutura, as
// regiões (`data-slot`), a ordem no DOM e as classes que carregam o contrato; "só um dos dois visível a
// 390, 1280 e 1440" e o `sticky` de verdade se provam por estilo calculado no E2E (e2e/passagem.spec.ts).

function region(slot: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
  if (!element) throw new Error(`região ${slot} ausente`);
  return element;
}

describe("RailLayout", () => {
  it("põe os filhos na coluna principal", () => {
    render(
      <RailLayout>
        <p>coluna</p>
      </RailLayout>,
    );

    expect(within(region("main")).getByText("coluna")).toBeInTheDocument();
  });

  it("sem rail e sem barra só existe a coluna principal", () => {
    render(
      <RailLayout>
        <p>coluna</p>
      </RailLayout>,
    );

    expect(document.querySelector('[data-slot="rail"]')).toBeNull();
    expect(document.querySelector('[data-slot="bar"]')).toBeNull();
    expect(
      document.querySelector('[data-slot="toast-offset-marker"]'),
    ).toBeNull();
  });

  it("rail e barra nulos ou falsos (a condição de quem usa deu falso) não criam região vazia", () => {
    render(
      <RailLayout rail={null} bar={false}>
        <p>coluna</p>
      </RailLayout>,
    );

    expect(document.querySelector('[data-slot="rail"]')).toBeNull();
    expect(document.querySelector('[data-slot="bar"]')).toBeNull();
    expect(
      document.querySelector('[data-slot="toast-offset-marker"]'),
    ).toBeNull();
  });

  it("o rail vai num <aside data-slot=rail> depois da coluna principal", () => {
    render(
      <RailLayout rail={<p>rail</p>}>
        <p>coluna</p>
      </RailLayout>,
    );

    const rail = region("rail");
    expect(rail.tagName).toBe("ASIDE");
    expect(within(rail).getByText("rail")).toBeInTheDocument();
    expect(
      region("main").compareDocumentPosition(rail) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("a grade é minmax(0,1fr) + 340px a partir de 1080 de área útil e uma coluna abaixo", () => {
    render(
      <RailLayout rail={<p>rail</p>}>
        <p>coluna</p>
      </RailLayout>,
    );

    const grid = region("main").parentElement;
    expect(grid).toHaveClass(
      "grid",
      "grid-cols-1",
      "gap-5",
      "@min-[1080px]/main:grid-cols-[minmax(0,1fr)_340px]",
    );
    expect(region("main")).toHaveClass("min-w-0");
  });

  it("o rail fica sticky a 20px do topo, no alto da linha, só com a área útil largura", () => {
    render(
      <RailLayout rail={<p>rail</p>}>
        <p>coluna</p>
      </RailLayout>,
    );

    expect(region("rail")).toHaveClass(
      "@min-[1080px]/main:sticky",
      "@min-[1080px]/main:top-5",
      "@min-[1080px]/main:self-start",
    );
  });

  it("railBelow padrão é 'hide': abaixo de 1080 o rail some por CSS (container query), não por JS", () => {
    render(
      <RailLayout rail={<p>rail</p>}>
        <p>coluna</p>
      </RailLayout>,
    );

    expect(region("rail")).toHaveClass("@max-[1079px]/main:hidden");
  });

  it("railBelow='stack': o rail continua visível abaixo de 1080 (desce para o fim)", () => {
    render(
      <RailLayout rail={<p>rail</p>} railBelow="stack">
        <p>coluna</p>
      </RailLayout>,
    );

    expect(region("rail")).not.toHaveClass("@max-[1079px]/main:hidden");
  });

  it("a barra é filha em fluxo, depois da grade, sticky, com margem de 20 e só abaixo de 1080", () => {
    render(
      <RailLayout rail={<p>rail</p>} bar={<p>barra</p>}>
        <p>coluna</p>
      </RailLayout>,
    );

    const bar = region("bar");
    const grid = region("main").parentElement as HTMLElement;
    expect(within(bar).getByText("barra")).toBeInTheDocument();
    expect(bar.parentElement).toBe(grid.parentElement);
    expect(
      grid.compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(bar).toHaveClass(
      "sticky",
      "mt-5",
      "bottom-3",
      "md:bottom-5",
      "@min-[1080px]/main:hidden",
    );
  });

  it("a barra leva a marca do deslocamento do toast dentro dela (e só ela)", () => {
    render(
      <RailLayout bar={<p>barra</p>}>
        <p>coluna</p>
      </RailLayout>,
    );

    expect(
      region("bar").querySelector('[data-slot="toast-offset-marker"]'),
    ).toBeInTheDocument();
    expect(
      document.querySelectorAll('[data-slot="toast-offset-marker"]'),
    ).toHaveLength(1);
  });

  it("o mesmo botão no rail e na barra: cada região acha o seu e o documento tem os dois", () => {
    render(
      <RailLayout
        rail={<button type="button">Entregar turno</button>}
        bar={<button type="button">Entregar turno</button>}
      >
        <p>coluna</p>
      </RailLayout>,
    );

    expect(
      screen.getAllByRole("button", { name: "Entregar turno" }),
    ).toHaveLength(2);
    expect(
      within(region("rail")).getAllByRole("button", { name: "Entregar turno" }),
    ).toHaveLength(1);
    expect(
      within(region("bar")).getAllByRole("button", { name: "Entregar turno" }),
    ).toHaveLength(1);
  });

  it("className vai na raiz sem apagar a coluna", () => {
    render(
      <RailLayout className="pt-4">
        <p>coluna</p>
      </RailLayout>,
    );

    expect(region("rail-layout")).toHaveClass("flex", "flex-col", "pt-4");
  });

  it("renderiza no servidor sem window (sem largura medida no render): o mesmo HTML sempre", () => {
    const tree = (
      <RailLayout rail={<p>rail</p>} bar={<p>barra</p>}>
        <p>coluna</p>
      </RailLayout>
    );

    const first = renderToStaticMarkup(tree);

    expect(first).toBe(renderToStaticMarkup(tree));
    expect(first).toContain('data-slot="rail"');
    expect(first).toContain('data-slot="bar"');
    expect(first).toContain('hidden=""');
  });
});
