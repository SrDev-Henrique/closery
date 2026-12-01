import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MOTION_DURATION } from "@/lib/motion";
import {
  MotionTree,
  recordStyle,
  stubReducedMotion,
  translateOf,
  wait,
} from "../../../test/motion";
import { Segmented, type SegmentedOption } from "./segmented";

const OPTIONS = [
  { id: "uld", name: "ULD", label: "ULD", color: "lilac" as const },
  { id: "carga", name: "Carga", label: "Carga", color: "peach" as const },
  { id: "todos", name: "Todos os setores", label: "Todos", color: null },
];

describe("Segmented (layout equal)", () => {
  it("é um radiogroup com os nomes acessíveis e os rótulos visíveis", () => {
    render(
      <Segmented
        options={OPTIONS}
        value="uld"
        onValueChange={vi.fn()}
        label="Setor"
      />,
    );
    const group = screen.getByRole("radiogroup", { name: "Setor" });
    expect(group).toHaveStyle("--n: 3");
    expect(screen.getByRole("radio", { name: "ULD" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(
      screen.getByRole("radio", { name: "Todos os setores" }),
    ).toHaveTextContent("Todos");
    expect(
      document.querySelector("[data-slot=sector-picker-thumb]"),
    ).toHaveAttribute("aria-hidden", "true");
  });

  it("chama onValueChange com o id da opção escolhida", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Segmented
        options={OPTIONS}
        value="uld"
        onValueChange={onValueChange}
        label="Setor"
      />,
    );
    await user.click(screen.getByRole("radio", { name: "Carga" }));
    expect(onValueChange).toHaveBeenCalledWith("carga");
  });

  it("desativado não muda o valor e deixa os segmentos mais claros", () => {
    render(
      <Segmented
        options={OPTIONS}
        value="uld"
        onValueChange={vi.fn()}
        label="Setor"
        disabled
      />,
    );
    expect(screen.getByRole("radiogroup", { name: "Setor" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByRole("radio", { name: "ULD" })).toHaveClass(
      "opacity-60",
    );
  });

  it("o rótulo marcado leva a tinta do thumb e a troca de cor usa o token de duração, nunca duration-[…]", () => {
    render(
      <Segmented
        options={OPTIONS}
        value="uld"
        onValueChange={vi.fn()}
        label="Setor"
      />,
    );
    const checked = screen.getByRole("radio", { name: "ULD" });
    expect(checked).toHaveClass(
      "aria-checked:text-thumb-foreground",
      "transition-colors",
    );
    expect(checked.className).not.toMatch(/duration-\[|ease-\[/);
    expect(checked.style.transitionDuration).toBe(`${MOTION_DURATION.base}s`);
  });
});

// O `fit` mede o segmento marcado contra o trilho, antes da pintura (library-docs §23, PA-07 e PA-08). O
// jsdom não mede: a tabela abaixo diz onde cada segmento está, em px relativos ao trilho; o trilho fica em
// `left: 10` e o radiogroup longe (500), para provar que a referência é o trilho.
describe("Segmented (layout fit)", () => {
  const TRACK_LEFT = 10;
  type Span = { left: number; width: number };
  const SPANS: Record<string, Span> = {
    ULD: { left: 0, width: 80 },
    Carga: { left: 80, width: 120 },
    "Todos os setores": { left: 200, width: 100 },
  };
  let spans: Record<string, Span> = {};
  let restoreMedia: () => void = () => {};
  const realRect = Element.prototype.getBoundingClientRect;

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
    spans = {};
    Element.prototype.getBoundingClientRect = function (this: Element) {
      if (this.getAttribute("data-slot") === "segmented-track") {
        return rect(TRACK_LEFT, 600);
      }
      if (this.getAttribute("role") === "radiogroup") return rect(500, 300);
      const span = spans[this.getAttribute("aria-label") ?? ""];
      return span ? rect(TRACK_LEFT + span.left, span.width) : rect(0, 0);
    };
  });

  afterEach(() => {
    Element.prototype.getBoundingClientRect = realRect;
    Reflect.deleteProperty(document, "fonts");
    restoreMedia();
    restoreMedia = () => {};
  });

  function fit(value: string, options: readonly SegmentedOption[] = OPTIONS) {
    return (
      <MotionTree>
        <Segmented
          options={options}
          value={value}
          onValueChange={vi.fn()}
          label="Setor"
          layout="fit"
        />
      </MotionTree>
    );
  }

  function thumb(): HTMLElement {
    const element = document.querySelector<HTMLElement>(
      "[data-slot=sector-picker-thumb]",
    );
    if (!element) throw new Error("thumb ausente");
    return element;
  }

  function resize() {
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
  }

  function scaleXOf(transform: string): number | null {
    const match = /scaleX\((-?[\d.]+)\)/.exec(transform);
    return match ? Number(match[1]) : null;
  }

  it("mede o segmento marcado contra o trilho, antes da pintura, e posiciona o thumb sem transição de CSS", () => {
    spans = SPANS;
    render(fit("carga"));

    // Síncrono: o `useLayoutEffect` já mediu e o React já re-renderizou antes de qualquer pintura.
    expect(thumb().style.left).toBe("80px");
    expect(thumb().style.width).toBe("120px");
    expect(thumb()).not.toHaveClass("opacity-0");
    expect(thumb().className).not.toMatch(/transition|duration-|ease-\[/);
    expect(thumb()).toHaveClass("shadow-thumb", "bg-thumb");
    expect(screen.getByRole("radiogroup", { name: "Setor" })).toHaveAttribute(
      "data-layout",
      "fit",
    );
    expect(screen.getByRole("radio", { name: "ULD" })).toHaveClass("px-5");
    expect(thumb().parentElement).toHaveAttribute(
      "data-slot",
      "segmented-track",
    );
  });

  it("nada anima na carga: o thumb nasce no lugar, sem deslocamento nem escala", async () => {
    restoreMedia = stubReducedMotion(false);
    spans = SPANS;
    render(fit("todos"));

    expect(thumb().style.left).toBe("200px");
    const seen = await recordStyle(thumb(), "transform", 300, () => {});
    expect(seen).toEqual(["none"]);
  });

  it("trocar de valor: o thumb vai ao lugar novo na hora, parte de onde estava (x e scaleX) e a mola o leva ao repouso", async () => {
    restoreMedia = stubReducedMotion(false);
    spans = SPANS;
    const { rerender } = render(fit("uld"));

    const seen = await recordStyle(thumb(), "transform", 700, () =>
      rerender(fit("carga")),
    );

    // O CSS (left/width) já é o do segmento novo; o transform é só a volta ao visual de antes.
    expect(thumb().style.left).toBe("80px");
    expect(thumb().style.width).toBe("120px");
    const first = seen[1] ?? "none";
    // antes: left 0, largura 80; depois: left 80, largura 120 => x = -80 e scaleX = 80/120.
    expect(translateOf(first, "X")?.value).toBeCloseTo(-80, 0);
    expect(scaleXOf(first)).toBeCloseTo(80 / 120, 1);
    const moved = seen
      .slice(1)
      .map((value) => translateOf(value, "X")?.value ?? 0);
    expect(moved.some((value) => value > -80 && value < 0)).toBe(true);
    await waitFor(() => expect(thumb().style.transform).toBe("none"));
  });

  it("no meio do voo parte do visual atual, não do lugar de destino anterior", async () => {
    restoreMedia = stubReducedMotion(false);
    spans = SPANS;
    const { rerender } = render(fit("uld"));
    rerender(fit("carga"));
    await wait(60);

    // No meio do voo: o thumb ainda está atrás do destino e mais estreito.
    const midX = translateOf(thumb().style.transform, "X")?.value ?? 0;
    const midScale = scaleXOf(thumb().style.transform) ?? 1;
    expect(midX).toBeLessThan(-10);
    expect(midScale).toBeLessThan(0.95);

    const seen = await recordStyle(thumb(), "transform", 100, () =>
      rerender(fit("todos")),
    );

    // Visual atual = left 80 + midX e largura 120 * midScale; destino = left 200, largura 100.
    // De "lugar de destino anterior" a conta daria x = 80 - 200 = -120 e scaleX = 120/100 = 1,2.
    const first = seen[1] ?? "none";
    expect(translateOf(first, "X")?.value ?? 0).toBeLessThanOrEqual(-125);
    expect(translateOf(first, "X")?.value ?? 0).toBeGreaterThanOrEqual(-200);
    expect(scaleXOf(first) ?? 1).toBeLessThan(1.15);
    expect(thumb().style.left).toBe("200px");
    await waitFor(() => expect(thumb().style.transform).toBe("none"));
  });

  it("com movimento reduzido o thumb vai direto: nunca ganha deslocamento nem escala", async () => {
    restoreMedia = stubReducedMotion(true);
    spans = SPANS;
    const { rerender } = render(fit("uld"));

    const seen = await recordStyle(thumb(), "transform", 300, () =>
      rerender(fit("todos")),
    );

    expect(seen).toEqual(["none"]);
    expect(thumb().style.left).toBe("200px");
    expect(thumb().style.width).toBe("100px");
  });

  it("o mesmo valor, mesmo com a lista de opções nova, não mexe o thumb", async () => {
    restoreMedia = stubReducedMotion(false);
    spans = SPANS;
    const { rerender } = render(fit("carga"));

    const seen = await recordStyle(thumb(), "transform", 200, () =>
      rerender(fit("carga", [...OPTIONS])),
    );

    expect(seen).toEqual(["none"]);
  });

  it("o resize remede e pula: nada anima", async () => {
    restoreMedia = stubReducedMotion(false);
    spans = SPANS;
    render(fit("carga"));
    spans = { ...SPANS, Carga: { left: 60, width: 140 } };

    const seen = await recordStyle(thumb(), "transform", 300, resize);

    expect(thumb().style.left).toBe("60px");
    expect(thumb().style.width).toBe("140px");
    expect(seen).toEqual(["none"]);
  });

  it("document.fonts.ready remede e pula: a fonte que chega muda a largura sem animar", async () => {
    restoreMedia = stubReducedMotion(false);
    let fontsLoaded!: () => void;
    const ready = new Promise<void>((resolve) => {
      fontsLoaded = resolve;
    });
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { ready },
    });
    spans = SPANS;
    render(fit("carga"));
    expect(thumb().style.width).toBe("120px");
    spans = { ...SPANS, Carga: { left: 84, width: 132 } };

    const seen = await recordStyle(thumb(), "transform", 300, () =>
      fontsLoaded(),
    );

    expect(thumb().style.left).toBe("84px");
    expect(thumb().style.width).toBe("132px");
    expect(seen).toEqual(["none"]);
  });

  it("antes da medida o thumb fica escondido e o rótulo marcado usa a tinta de foreground (legível sobre seg); medido, volta à do thumb", () => {
    spans = {};
    render(fit("carga"));
    const checked = screen.getByRole("radio", { name: "Carga" });

    expect(thumb()).toHaveClass("opacity-0");
    expect(checked).toHaveClass("aria-checked:text-foreground");
    expect(checked).not.toHaveClass("aria-checked:text-thumb-foreground");

    spans = SPANS;
    resize();

    expect(thumb()).not.toHaveClass("opacity-0");
    expect(checked).toHaveClass("aria-checked:text-thumb-foreground");
    expect(checked).not.toHaveClass("aria-checked:text-foreground");
  });

  it("largura zero (trilho escondido) esconde o thumb de novo em vez de deixar um thumb de 0px", () => {
    spans = SPANS;
    render(fit("carga"));
    expect(thumb()).not.toHaveClass("opacity-0");

    spans = {};
    resize();

    expect(thumb()).toHaveClass("opacity-0");
    expect(screen.getByRole("radio", { name: "Carga" })).toHaveClass(
      "aria-checked:text-foreground",
    );
  });

  it("valor fora da lista: nenhum radio marcado, thumb escondido e nada quebra", () => {
    spans = SPANS;
    expect(() => render(fit("outro"))).not.toThrow();
    for (const item of screen.getAllByRole("radio")) {
      expect(item).toHaveAttribute("aria-checked", "false");
    }
    expect(thumb()).toHaveClass("opacity-0");
  });

  it("seis opções (o trilho rola): mede o último segmento contra o trilho, não contra o grupo", () => {
    const six = [
      ...OPTIONS,
      { id: "a", name: "Rampa", label: "Rampa", color: "pink" as const },
      { id: "b", name: "Balcão", label: "Balcão", color: "green" as const },
      { id: "c", name: "Operações", label: "Operações", color: "sky" as const },
    ];
    spans = { ...SPANS, Operações: { left: 520, width: 130 } };
    render(fit("c", six));

    expect(thumb().style.left).toBe("520px");
    expect(thumb().style.width).toBe("130px");
    expect(screen.getByRole("radiogroup", { name: "Setor" })).toHaveClass(
      "overflow-x-auto",
    );
  });
});

describe("Segmented (props aditivas: size, itemClassName, focusRing)", () => {
  function setup(props: Partial<ComponentProps<typeof Segmented>> = {}) {
    render(
      <Segmented
        options={OPTIONS}
        value="uld"
        onValueChange={vi.fn()}
        label="Setor"
        {...props}
      />,
    );
    return {
      group: screen.getByRole("radiogroup", { name: "Setor" }),
      radios: screen.getAllByRole("radio"),
    };
  }

  it("o padrão é o de hoje: trilho de 48, alvo só no celular e anel inset no item", () => {
    const { group, radios } = setup();
    expect(group).toHaveClass("h-12");
    expect(group).not.toHaveClass("h-11");
    for (const radio of radios) {
      expect(radio).toHaveClass(
        "max-md:-my-0.5",
        "max-md:h-11",
        "text-[15px]",
        "focus-visible:ring-2",
        "focus-visible:ring-ring",
        "focus-visible:ring-inset",
      );
      expect(radio).not.toHaveClass("-my-1");
      expect(radio).not.toHaveClass("after:inset-y-1");
    }
  });

  it("size 'sm': trilho de 44 e alvo de 44 em todas as larguras", () => {
    const { group, radios } = setup({ size: "sm" });
    expect(group).toHaveClass("h-11");
    expect(group).not.toHaveClass("h-12");
    for (const radio of radios) {
      expect(radio).toHaveClass("-my-1", "h-11");
      expect(radio).not.toHaveClass("max-md:-my-0.5");
      expect(radio).not.toHaveClass("max-md:h-11");
    }
  });

  it("itemClassName vence o corpo padrão e a largura vem por className", () => {
    const { group, radios } = setup({
      itemClassName: "text-[13px]",
      className: "w-full bg-accent",
    });
    for (const radio of radios) {
      expect(radio).toHaveClass("text-[13px]");
      expect(radio).not.toHaveClass("text-[15px]");
    }
    expect(group).toHaveClass("w-full", "bg-accent");
    expect(group).not.toHaveClass("bg-seg");
    expect(group.className).not.toContain("w-[min(");
  });

  it("focusRing 'pill': anel só na pílula visível, pelo after:, sem ring-inset no alvo", () => {
    const { radios } = setup({ size: "sm", focusRing: "pill" });
    for (const radio of radios) {
      expect(radio).toHaveClass(
        "focus-visible:ring-0",
        "focus-visible:outline-none",
        "after:pointer-events-none",
        "after:absolute",
        "after:inset-x-0",
        "after:inset-y-1",
        "after:rounded-full",
        "focus-visible:after:outline-2",
        "focus-visible:after:outline-solid",
        "focus-visible:after:outline-transparent",
        "focus-visible:after:ring-2",
        "focus-visible:after:ring-ring",
      );
      expect(radio).not.toHaveClass("focus-visible:ring-inset");
    }
  });

  it("o layout equal com as props novas continua dividindo o trilho em 100%/N", () => {
    setup({ size: "sm", focusRing: "pill" });
    const thumb = document.querySelector<HTMLElement>(
      "[data-slot=sector-picker-thumb]",
    );
    expect(thumb).toHaveClass(
      "left-[calc(var(--i)*100%/var(--n))]",
      "w-[calc(100%/var(--n))]",
    );
  });

  it("o layout fit aceita as props novas sem perder o data-layout", () => {
    const { group } = setup({
      layout: "fit",
      size: "sm",
      itemClassName: "px-3",
    });
    expect(group).toHaveAttribute("data-layout", "fit");
  });
});
