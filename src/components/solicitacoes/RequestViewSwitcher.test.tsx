import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  defaultRequestFilters,
  type RequestFilters,
  type RequestView,
} from "@/features/requests/requestFilters";
import {
  createNavigationHold,
  NavigationHolder,
} from "../../../test/historyScope";
import { RequestsScope } from "./RequestsScope";
import { RequestViewSwitcher } from "./RequestViewSwitcher";

const mocks = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
}));

const HREFS = {
  board: "/solicitacoes?visao=quadro",
  list: "/solicitacoes?visao=lista",
  table: "/solicitacoes?visao=tabela",
};

function tree({
  filters = defaultRequestFilters(),
  extras = {},
  current = "board",
  note = null,
  className,
}: {
  filters?: RequestFilters;
  extras?: { sector?: string };
  current?: RequestView;
  note?: string | null;
  className?: string;
} = {}) {
  return (
    <RequestsScope filters={filters} extras={extras}>
      <RequestViewSwitcher
        current={current}
        hrefs={HREFS}
        note={note}
        className={className}
      />
    </RequestsScope>
  );
}

describe("RequestViewSwitcher", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.replace.mockReset();
  });

  it("é a navegação Visão com três links, na ordem Quadro, Lista, Tabela, e um ícone decorativo em cada", () => {
    render(tree());

    const nav = screen.getByRole("navigation", { name: "Visão" });
    const links = within(nav).getAllByRole("link");
    expect(
      links.map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["Quadro", HREFS.board],
      ["Lista", HREFS.list],
      ["Tabela", HREFS.table],
    ]);
    for (const link of links) {
      expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
      // Sem radiogroup: são links (SE-E4).
      expect(link).not.toHaveAttribute("role", "radio");
    }
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });

  it.each([
    ["board", "Quadro"],
    ["list", "Lista"],
    ["table", "Tabela"],
  ] as const)("a visão %s é a única com aria-current", (current, name) => {
    render(tree({ current }));

    expect(screen.getByRole("link", { name })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen
        .getAllByRole("link")
        .filter((link) => link.hasAttribute("aria-current")),
    ).toHaveLength(1);
  });

  it("o className vai ao invólucro (a tela usa para mostrar um seletor por largura)", () => {
    const { container } = render(tree({ className: "md:hidden" }));

    const box = container.querySelector('[data-slot="request-view-switcher"]');
    expect(box).toHaveClass("md:hidden", "flex");
    expect(box).toContainElement(
      screen.getByRole("navigation", { name: "Visão" }),
    );
  });

  it("o seletor mede 390 no desktop e ocupa a largura toda no celular; o alvo é o de 44 do Segmented", () => {
    render(tree());

    const nav = screen.getByRole("navigation", { name: "Visão" });
    expect(nav).toHaveClass("w-[390px]", "max-md:w-full");
    for (const link of screen.getAllByRole("link")) {
      expect(link.className).toContain("max-md:h-11");
    }
  });

  it("a nota mono fica à direita e só no desktop; sem nota, nada é desenhado", () => {
    const { rerender } = render(
      tree({ note: "Todas as datas, da mais recente à mais antiga" }),
    );

    const note = screen.getByText(
      "Todas as datas, da mais recente à mais antiga",
    );
    expect(note).toHaveClass(
      "font-mono",
      "text-[13px]",
      "text-muted-foreground",
      "max-md:hidden",
    );

    rerender(tree({ note: null }));
    expect(
      screen.queryByText("Todas as datas, da mais recente à mais antiga"),
    ).toBeNull();
  });

  it("o clique simples navega pelo escopo (push), sem deixar o navegador seguir o link", () => {
    render(tree());

    const followed = fireEvent.click(
      screen.getByRole("link", { name: "Tabela" }),
    );

    expect(followed).toBe(false);
    expect(mocks.push).toHaveBeenCalledExactlyOnceWith(
      "/solicitacoes?visao=tabela",
    );
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("a visão nova mantém os filtros e o setor, e zera a paginação", () => {
    render(
      tree({
        current: "list",
        extras: { sector: "abc" },
        filters: {
          ...defaultRequestFilters(),
          view: "list",
          search: "rede",
          status: "open",
          page: 3,
          limits: {
            requested: 60,
            in_transit: 20,
            delivered: 20,
            cancelled: 20,
          },
        },
      }),
    );

    fireEvent.click(screen.getByRole("link", { name: "Quadro" }));

    expect(mocks.push).toHaveBeenCalledExactlyOnceWith(
      "/solicitacoes?visao=quadro&status=abertas&busca=rede&setor=abc",
    );
  });

  it("a escolha aparece na hora (aria-current muda antes do servidor) e volta ao que o servidor mandou se a navegação não chega", async () => {
    const hold = createNavigationHold();
    mocks.push.mockImplementation(() => hold.arm());
    render(
      <>
        <NavigationHolder hold={hold} />
        {tree({ current: "board" })}
      </>,
    );

    fireEvent.click(screen.getByRole("link", { name: "Tabela" }));

    expect(screen.getByRole("link", { name: "Tabela" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Quadro" })).not.toHaveAttribute(
      "aria-current",
    );

    await act(async () => hold.release());
    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Quadro" })).toHaveAttribute(
        "aria-current",
        "page",
      ),
    );
  });

  it("com Status = Cancelada o Quadro cede a Lista (o aviso otimista também), e a Tabela continua Tabela", () => {
    const cancelled = {
      ...defaultRequestFilters(),
      status: "cancelled" as const,
    };
    const { rerender } = render(
      tree({ filters: { ...cancelled, view: "board" }, current: "list" }),
    );
    expect(screen.getByRole("link", { name: "Lista" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Quadro" })).not.toHaveAttribute(
      "aria-current",
    );

    // Sem `visao` o servidor manda a Lista; o filtro otimista também cai na Lista.
    rerender(tree({ filters: { ...cancelled, view: null }, current: "board" }));
    expect(screen.getByRole("link", { name: "Lista" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    rerender(
      tree({ filters: { ...cancelled, view: "table" }, current: "table" }),
    );
    expect(screen.getByRole("link", { name: "Tabela" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("sem visao na URL cada instância mostra o `current` que a tela mandou", () => {
    render(
      tree({
        filters: { ...defaultRequestFilters(), view: null },
        current: "list",
      }),
    );

    expect(screen.getByRole("link", { name: "Lista" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("fora de um RequestsScope a peça lança (ela não funciona sozinha)", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(<RequestViewSwitcher current="board" hrefs={HREFS} note={null} />),
    ).toThrow();
    spy.mockRestore();
  });
});
