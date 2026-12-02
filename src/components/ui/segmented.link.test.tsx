import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { List, SquareKanban, Table2 } from "lucide-react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  MotionTree,
  recordStyle,
  stubReducedMotion,
  translateOf,
} from "../../../test/motion";
import { Segmented, type SegmentedOption } from "./segmented";

// O `Link` real precisa do roteador do app; o mock devolve um <a> e preserva o `onClick` (o que o Segmented decide).
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: ComponentProps<"a">) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const VIEWS: readonly SegmentedOption[] = [
  {
    id: "quadro",
    name: "Quadro",
    label: "Quadro",
    icon: SquareKanban,
    href: "/solicitacoes?visao=quadro",
  },
  {
    id: "lista",
    name: "Lista",
    label: "Lista",
    icon: List,
    href: "/solicitacoes?visao=lista",
  },
  {
    id: "tabela",
    name: "Tabela",
    label: "Tabela",
    icon: Table2,
    href: "/solicitacoes?visao=tabela",
  },
];

function views(
  props: Partial<ComponentProps<typeof Segmented>> = {},
): React.ReactElement {
  return (
    <Segmented
      mode="link"
      options={VIEWS}
      value="quadro"
      onValueChange={vi.fn()}
      label="Visão"
      {...props}
    />
  );
}

/**
 * Dispara o clique e diz se o componente o cancelou. O ouvinte do `document` roda depois do React (o
 * React escuta na raiz) e cancela o clique, para o jsdom nunca tentar navegar.
 */
function click(
  element: Element,
  init: MouseEventInit = {},
): { canceledByComponent: boolean } {
  let canceled = false;
  const spy = (event: Event) => {
    canceled = event.defaultPrevented;
    event.preventDefault();
  };
  document.addEventListener("click", spy);
  try {
    fireEvent.click(element, { button: 0, ...init });
  } finally {
    document.removeEventListener("click", spy);
  }
  return { canceledByComponent: canceled };
}

describe("Segmented mode=link: a semântica", () => {
  it("é um nav nomeado com um link por opção, sem radiogroup nem radio", () => {
    render(views());
    expect(
      screen.getByRole("navigation", { name: "Visão" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/solicitacoes?visao=quadro",
      "/solicitacoes?visao=lista",
      "/solicitacoes?visao=tabela",
    ]);
  });

  it("só a opção atual leva aria-current=page, e acompanha o value", () => {
    const { rerender } = render(views({ value: "lista" }));
    expect(screen.getByRole("link", { name: "Lista" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Quadro" })).not.toHaveAttribute(
      "aria-current",
    );
    expect(screen.getByRole("link", { name: "Tabela" })).not.toHaveAttribute(
      "aria-current",
    );
    rerender(views({ value: "tabela" }));
    expect(screen.getByRole("link", { name: "Tabela" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Lista" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("valor fora da lista: nenhum aria-current, thumb escondido e nada quebra", () => {
    expect(() => render(views({ value: "outra" }))).not.toThrow();
    for (const link of screen.getAllByRole("link")) {
      expect(link).not.toHaveAttribute("aria-current");
    }
    expect(
      document.querySelector("[data-slot=sector-picker-thumb]"),
    ).toHaveClass("opacity-0");
  });

  it("o nome acessível é o `name` e o texto visível é o `label`", () => {
    render(
      views({
        options: [
          {
            id: "todos",
            name: "Todos os setores",
            label: "Todos",
            href: "/x",
          },
        ],
        value: "todos",
      }),
    );
    expect(
      screen.getByRole("link", { name: "Todos os setores" }),
    ).toHaveTextContent("Todos");
  });

  it("o thumb e o layout equal são os de sempre; a marcada usa a tinta do thumb e o peso pelo aria-current", () => {
    render(views({ value: "lista" }));
    expect(screen.getByRole("navigation", { name: "Visão" })).toHaveAttribute(
      "data-layout",
      "equal",
    );
    expect(screen.getByRole("navigation", { name: "Visão" })).toHaveStyle(
      "--n: 3",
    );
    const thumb = document.querySelector("[data-slot=sector-picker-thumb]");
    expect(thumb).toHaveClass(
      "bg-thumb",
      "shadow-thumb",
      "left-[calc(var(--i)*100%/var(--n))]",
    );
    const current = screen.getByRole("link", { name: "Lista" });
    expect(current).toHaveClass(
      "aria-[current=page]:text-thumb-foreground",
      "aria-[current=page]:font-bold",
      "transition-colors",
    );
    expect(current.className).not.toMatch(/aria-checked:/);
    expect(current.className).not.toMatch(/duration-\[|ease-\[/);
  });

  it("a largura e o corpo vêm por className e itemClassName, como no modo radio (o seletor de visão: 390 e 14px)", () => {
    render(
      views({ className: "w-[390px]", itemClassName: "gap-2 text-[14px]" }),
    );
    expect(screen.getByRole("navigation", { name: "Visão" })).toHaveClass(
      "w-[390px]",
      "h-12",
      "bg-seg",
    );
    for (const link of screen.getAllByRole("link")) {
      expect(link).toHaveClass("text-[14px]", "gap-2");
      expect(link).not.toHaveClass("text-[15px]");
    }
  });
});

describe("Segmented mode=link: o clique", () => {
  it("o clique simples cancela a navegação do link e chama onValueChange com o id", () => {
    const onValueChange = vi.fn();
    render(views({ onValueChange }));
    const { canceledByComponent } = click(
      screen.getByRole("link", { name: "Lista" }),
    );
    expect(canceledByComponent).toBe(true);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("lista");
  });

  it("clicar na opção atual cancela o clique e não chama nada (não navega para onde já está)", () => {
    const onValueChange = vi.fn();
    render(views({ onValueChange, value: "quadro" }));
    const { canceledByComponent } = click(
      screen.getByRole("link", { name: "Quadro" }),
    );
    expect(canceledByComponent).toBe(true);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it.each([
    ["Ctrl", { ctrlKey: true }],
    ["Meta", { metaKey: true }],
    ["Shift", { shiftKey: true }],
    ["Alt", { altKey: true }],
    ["o botão do meio", { button: 1 }],
  ] as const)("com %s o link segue sozinho: nada é cancelado e onValueChange não é chamado", (_name, init) => {
    const onValueChange = vi.fn();
    render(views({ onValueChange }));
    const { canceledByComponent } = click(
      screen.getByRole("link", { name: "Lista" }),
      init,
    );
    expect(canceledByComponent).toBe(false);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("o teclado (Tab e Enter) aciona como o clique simples", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(views({ onValueChange }));
    await user.tab();
    expect(screen.getByRole("link", { name: "Quadro" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("link", { name: "Lista" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("lista");
  });

  it("desativado: nenhum clique passa (nem com Ctrl), o nav e os links dizem aria-disabled e saem da ordem de Tab", () => {
    const onValueChange = vi.fn();
    render(views({ onValueChange, disabled: true }));
    expect(screen.getByRole("navigation", { name: "Visão" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    for (const link of screen.getAllByRole("link")) {
      expect(link).toHaveAttribute("aria-disabled", "true");
      expect(link).toHaveAttribute("tabindex", "-1");
      expect(link).toHaveClass("opacity-60");
    }
    const lista = screen.getByRole("link", { name: "Lista" });
    expect(click(lista).canceledByComponent).toBe(true);
    expect(click(lista, { ctrlKey: true }).canceledByComponent).toBe(true);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("habilitado não leva aria-disabled nem tabindex", () => {
    render(views());
    for (const link of screen.getAllByRole("link")) {
      expect(link).not.toHaveAttribute("aria-disabled");
      expect(link).not.toHaveAttribute("tabindex");
    }
  });
});

describe("Segmented mode=link: erro e limites", () => {
  it("uma opção sem href lança no render, nomeando a opção", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(
        views({
          options: [
            { id: "quadro", name: "Quadro", label: "Quadro", href: "/a" },
            { id: "lista", name: "Lista", label: "Lista" },
          ],
        }),
      ),
    ).toThrow('Segmented mode="link": a opção "lista" não tem href');
    spy.mockRestore();
  });

  it("uma opção só e nome longo não quebram; o rótulo trunca com o nome inteiro no title", () => {
    const long = "Visão com um nome muito comprido para caber no trilho";
    render(
      views({
        options: [{ id: "a", name: long, label: long, href: "/a" }],
        value: "a",
      }),
    );
    const link = screen.getByRole("link", { name: long });
    expect(link).toHaveAttribute("aria-current", "page");
    expect(screen.getByTitle(long)).toHaveClass("truncate");
  });

  it("sem opções o nav existe e fica sem links", () => {
    render(views({ options: [], value: "" }));
    expect(
      screen.getByRole("navigation", { name: "Visão" }),
    ).toBeInTheDocument();
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });

  it("o modo padrão continua radiogroup (nenhum nav)", () => {
    render(
      <Segmented
        options={[
          { id: "a", name: "A", label: "A" },
          { id: "b", name: "B", label: "B" },
        ]}
        value="a"
        onValueChange={vi.fn()}
        label="Setor"
      />,
    );
    expect(
      screen.getByRole("radiogroup", { name: "Setor" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });
});

describe("Segmented: o ícone da opção (os dois modos)", () => {
  it("modo link: um ícone de 16px por opção, decorativo, antes do rótulo", () => {
    render(views());
    for (const link of screen.getAllByRole("link")) {
      const icon = link.querySelector("svg");
      expect(icon).not.toBeNull();
      expect(icon).toHaveAttribute("aria-hidden", "true");
      expect(icon).toHaveClass("size-4", "flex-none");
      expect(icon?.nextElementSibling).toHaveClass("truncate");
    }
  });

  it("modo radio: o ícone aparece também e o nome acessível continua sendo o `name`", () => {
    render(
      <Segmented
        options={[
          { id: "a", name: "Quadro", label: "Quadro", icon: SquareKanban },
          { id: "b", name: "Lista", label: "Lista" },
        ]}
        value="a"
        onValueChange={vi.fn()}
        label="Visão"
      />,
    );
    const first = screen.getByRole("radio", { name: "Quadro" });
    expect(first.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(
      screen.getByRole("radio", { name: "Lista" }).querySelector("svg"),
    ).toBeNull();
  });

  it("sem ícone nenhum svg entra (Passagens e Início não mudam)", () => {
    render(
      <Segmented
        options={[{ id: "a", name: "A", label: "A", color: "lilac" }]}
        value="a"
        onValueChange={vi.fn()}
        label="Setor"
      />,
    );
    expect(document.querySelector("svg")).toBeNull();
    expect(document.querySelector("[data-sector-dot]")).not.toBeNull();
  });
});

// O `fit` do modo link mede o link marcado ([aria-current="page"]) contra o trilho, como o radio marcado.
describe("Segmented mode=link com layout fit: o thumb", () => {
  const TRACK_LEFT = 10;
  type Span = { left: number; width: number };
  const SPANS: Record<string, Span> = {
    Quadro: { left: 0, width: 90 },
    Lista: { left: 90, width: 100 },
    Tabela: { left: 190, width: 110 },
  };
  const realRect = Element.prototype.getBoundingClientRect;
  let restoreMedia: () => void = () => {};

  function rect(left: number, width: number): DOMRect {
    return {
      x: left,
      y: 0,
      left,
      top: 0,
      right: left + width,
      bottom: 44,
      width,
      height: 44,
      toJSON: () => ({}),
    };
  }

  beforeEach(() => {
    Element.prototype.getBoundingClientRect = function (this: Element) {
      if (this.getAttribute("data-slot") === "segmented-track") {
        return rect(TRACK_LEFT, 600);
      }
      const span = SPANS[this.getAttribute("aria-label") ?? ""];
      return span ? rect(TRACK_LEFT + span.left, span.width) : rect(0, 0);
    };
  });

  afterEach(() => {
    Element.prototype.getBoundingClientRect = realRect;
    restoreMedia();
    restoreMedia = () => {};
  });

  function fitViews(value: string) {
    return <MotionTree>{views({ layout: "fit", value })}</MotionTree>;
  }

  function thumb(): HTMLElement {
    const element = document.querySelector<HTMLElement>(
      "[data-slot=sector-picker-thumb]",
    );
    if (!element) throw new Error("thumb ausente");
    return element;
  }

  it("mede o link atual contra o trilho, na carga, sem animar", () => {
    restoreMedia = stubReducedMotion(false);
    render(fitViews("lista"));
    expect(thumb().style.left).toBe("90px");
    expect(thumb().style.width).toBe("100px");
    expect(thumb()).not.toHaveClass("opacity-0");
    expect(thumb().style.transform).toBe("none");
  });

  it("trocar de visão: o thumb parte de onde estava e a mola o leva ao repouso", async () => {
    restoreMedia = stubReducedMotion(false);
    const { rerender } = render(fitViews("lista"));
    const seen = await recordStyle(thumb(), "transform", 700, () =>
      rerender(fitViews("tabela")),
    );
    expect(thumb().style.left).toBe("190px");
    expect(thumb().style.width).toBe("110px");
    // antes: left 90; depois: left 190 => x inicial = -100.
    expect(translateOf(seen[1] ?? "none", "X")?.value).toBeCloseTo(-100, 0);
    await waitFor(() => expect(thumb().style.transform).toBe("none"));
  });

  it("com movimento reduzido o thumb vai direto: nunca ganha deslocamento", async () => {
    restoreMedia = stubReducedMotion(true);
    const { rerender } = render(fitViews("quadro"));
    const seen = await recordStyle(thumb(), "transform", 300, () =>
      rerender(fitViews("tabela")),
    );
    expect(seen).toEqual(["none"]);
    expect(thumb().style.left).toBe("190px");
  });

  it("antes da medida (trilho sem largura) o thumb fica escondido e o rótulo atual usa foreground", () => {
    Element.prototype.getBoundingClientRect = () => rect(0, 0);
    render(fitViews("lista"));
    expect(thumb()).toHaveClass("opacity-0");
    expect(screen.getByRole("link", { name: "Lista" })).toHaveClass(
      "aria-[current=page]:text-foreground",
    );
    expect(screen.getByRole("link", { name: "Lista" })).not.toHaveClass(
      "aria-[current=page]:text-thumb-foreground",
    );
  });
});
