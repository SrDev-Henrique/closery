import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SheetTitle } from "@/components/ui/sheet";
import { MotionTree, styleOnInsert, translateOf } from "../../../test/motion";
import {
  RequestSheet,
  RequestSheetStatus,
  RequestSheetStatusSkeleton,
} from "./RequestSheet";

const mocks = vi.hoisted(() => ({
  back: vi.fn(),
  params: { id: "a" } as { id?: string },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ back: mocks.back }),
  useParams: () => mocks.params,
}));

const MOBILE_QUERY = "(max-width: 859px)";
const REDUCE_QUERY = /prefers-reduced-motion(?!\s*:\s*no-preference)/;

// Troca o matchMedia: `mobile` vale a consulta do useIsMobile; `reduce`, a do movimento reduzido.
function stubMedia({
  mobile = false,
  reduce = false,
}: {
  mobile?: boolean;
  reduce?: boolean;
}): () => void {
  const original = window.matchMedia;
  window.matchMedia = (query: string): MediaQueryList => ({
    matches:
      (mobile && query === MOBILE_QUERY) ||
      (reduce && REDUCE_QUERY.test(query)),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  });
  return () => {
    window.matchMedia = original;
  };
}

function slot(name: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(`[data-slot="${name}"]`);
  if (!found) throw new Error(`${name} ausente`);
  return found;
}

function Counter() {
  const [count, setCount] = useState(0);
  return (
    <button type="button" onClick={() => setCount(count + 1)}>
      Contar {count}
    </button>
  );
}

function setup() {
  return render(
    <RequestSheet>
      <SheetTitle>Solicitação para Doca 3</SheetTitle>
      <p>Conteúdo do detalhe</p>
    </RequestSheet>,
  );
}

describe("RequestSheet", () => {
  let restoreMedia: () => void = () => {};

  beforeEach(() => {
    mocks.back.mockReset();
    mocks.params = { id: "a" };
  });

  afterEach(() => {
    restoreMedia();
    restoreMedia = () => {};
  });

  it("abre sempre (open constante) com o conteúdo dentro de um dialog", () => {
    setup();

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("Conteúdo do detalhe");
    expect(
      screen.getByRole("heading", { name: "Solicitação para Doca 3" }),
    ).toBeInTheDocument();
  });

  it("no desktop é um painel solto das bordas: 12 em cima, à direita e embaixo, até 540 de largura, raio 32, sombra do preview e anel", () => {
    setup();

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("data-side", "right");
    expect(dialog).toHaveClass(
      "data-[side=right]:inset-y-3",
      "data-[side=right]:right-3",
      "data-[side=right]:h-auto",
      "data-[side=right]:w-[min(540px,calc(100%-24px))]",
      "data-[side=right]:sm:max-w-none",
      "rounded-[32px]",
      "bg-card",
      "[box-shadow:var(--shadow-preview)]",
      "ring-1",
      "ring-foreground/10",
    );
    // O w-3/4, o max-w-sm e a borda do Sheet de hoje saem (o cn troca os do mesmo lado).
    expect(dialog).not.toHaveClass("data-[side=right]:w-3/4");
    expect(dialog).not.toHaveClass("data-[side=right]:w-full");
    expect(dialog).not.toHaveClass("data-[side=right]:sm:max-w-sm");
    expect(dialog).not.toHaveClass("data-[side=right]:border-l");
    expect(dialog).not.toHaveClass("bg-popover");
    expect(
      document.querySelector('[data-slot="request-sheet-handle"]'),
    ).toHaveClass("md:hidden");
  });

  it("abaixo de 860 vira bottom sheet: preso embaixo, topo a 5%, raio 32 só em cima e a alça", () => {
    restoreMedia = stubMedia({ mobile: true });
    setup();

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("data-side", "bottom");
    expect(dialog).toHaveClass(
      "data-[side=bottom]:top-[5%]",
      "data-[side=bottom]:rounded-b-none",
      "data-[side=bottom]:border-t-0",
      "rounded-[32px]",
    );
    const handle = slot("request-sheet-handle");
    expect(handle).toHaveAttribute("aria-hidden", "true");
    expect(handle.firstElementChild).toHaveClass("h-[5px]", "w-10");
  });

  it("o véu é o scrim e não borra o fundo", () => {
    setup();

    const overlay = slot("sheet-overlay");
    expect(overlay).toHaveClass(
      "bg-scrim",
      "supports-backdrop-filter:backdrop-blur-none",
    );
    expect(overlay).not.toHaveClass("bg-black/10");
  });

  it("o botão de fechar tem texto, é o único e tem a pele accent de 40 (44 no celular)", () => {
    setup();

    const close = screen.getByRole("button", { name: "Fechar" });
    expect(close).toHaveTextContent("Fechar");
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(close).toHaveClass("bg-accent", "h-10", "px-4", "max-md:h-11");
    // O twMerge descarta o h-11 do pill-sm: só o do max-md: sobra.
    expect(close).not.toHaveClass("h-11");
  });

  it("o painel tem a sombra do preview (a propriedade arbitrária vence o shadow-lg do Sheet, que o cn não descarta)", () => {
    setup();

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveClass("[box-shadow:var(--shadow-preview)]");
  });

  it("a barra tem o lugar dos selos à esquerda e o Fechar à direita, fora do corpo que rola", () => {
    setup();

    const bar = slot("request-sheet-bar");
    const close = screen.getByRole("button", { name: "Fechar" });
    expect(bar).toContainElement(close);
    expect(bar).toContainElement(slot("request-sheet-status"));
    expect(
      slot("request-sheet-status").compareDocumentPosition(close) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).not.toBe(0);
    const body = slot("request-sheet-body");
    expect(body).not.toContainElement(close);
    expect(body).toHaveClass(
      "min-h-0",
      "flex-1",
      "overflow-y-auto",
      "gap-7",
      "px-5",
    );
    expect(body).toHaveTextContent("Conteúdo do detalhe");
  });

  it("o foco inicial é o Fechar e nunca cai no body", async () => {
    setup();

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Fechar" })).toHaveFocus(),
    );
    expect(document.body).not.toHaveFocus();
  });

  it("RequestSheetStatus põe o conteúdo na barra, à esquerda do Fechar, e não no corpo", () => {
    render(
      <RequestSheet>
        <RequestSheetStatus>
          <span>Selo de teste</span>
        </RequestSheetStatus>
        <SheetTitle>Solicitação para Doca 3</SheetTitle>
      </RequestSheet>,
    );

    expect(
      within(slot("request-sheet-status")).getByText("Selo de teste"),
    ).toBeInTheDocument();
    expect(
      within(slot("request-sheet-body")).queryByText("Selo de teste"),
    ).toBeNull();
  });

  it("RequestSheetStatus fora do painel desenha no lugar (a página e os testes de peça)", () => {
    render(
      <RequestSheetStatus>
        <span>Selo solto</span>
      </RequestSheetStatus>,
    );

    expect(screen.getByText("Selo solto")).toBeInTheDocument();
  });

  it("RequestSheetStatusSkeleton desenha os dois blocos de selo na barra", () => {
    render(
      <RequestSheet>
        <RequestSheetStatusSkeleton />
        <SheetTitle>Carregando solicitação</SheetTitle>
      </RequestSheet>,
    );

    const blocks = within(slot("request-sheet-status")).getAllByText("", {
      selector: '[data-slot="skeleton"]',
    });
    expect(blocks).toHaveLength(2);
    for (const block of blocks)
      expect(block).toHaveClass("h-7", "rounded-full");
  });

  it("o corpo volta ao topo e o estado dos filhos zera quando o id muda; com o mesmo id (router.refresh) fica como está", async () => {
    const tree = () => (
      <RequestSheet>
        <SheetTitle>Solicitação para Doca 3</SheetTitle>
        <Counter />
      </RequestSheet>
    );
    const { rerender } = render(tree());
    const before = slot("request-sheet-body");
    before.scrollTop = 240;
    await userEvent.click(screen.getByRole("button", { name: "Contar 0" }));
    expect(
      screen.getByRole("button", { name: "Contar 1" }),
    ).toBeInTheDocument();

    rerender(tree());
    expect(slot("request-sheet-body")).toBe(before);
    expect(before.scrollTop).toBe(240);
    expect(
      screen.getByRole("button", { name: "Contar 1" }),
    ).toBeInTheDocument();

    mocks.params = { id: "b" };
    rerender(tree());

    const after = slot("request-sheet-body");
    expect(after).not.toBe(before);
    expect(after.scrollTop).toBe(0);
    expect(
      screen.getByRole("button", { name: "Contar 0" }),
    ).toBeInTheDocument();
  });

  it("Escape volta no histórico", async () => {
    setup();

    await userEvent.keyboard("{Escape}");

    expect(mocks.back).toHaveBeenCalledTimes(1);
  });

  it("Fechar volta no histórico", async () => {
    setup();

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(mocks.back).toHaveBeenCalledTimes(1);
  });

  it("Escape duas vezes seguidas volta uma vez só", async () => {
    setup();

    await userEvent.keyboard("{Escape}");
    await userEvent.keyboard("{Escape}");

    expect(mocks.back).toHaveBeenCalledTimes(1);
  });

  it("Escape e depois Fechar volta uma vez só", async () => {
    setup();

    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(mocks.back).toHaveBeenCalledTimes(1);
  });

  it("a Activity esconde e revela a mesma instância: a trava é liberada", async () => {
    const tree = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <RequestSheet>
          <SheetTitle>Solicitação para Doca 3</SheetTitle>
          <p>Conteúdo do detalhe</p>
        </RequestSheet>
      </Activity>
    );
    const { rerender } = render(tree("visible"));
    await userEvent.keyboard("{Escape}");
    expect(mocks.back).toHaveBeenCalledTimes(1);

    rerender(tree("hidden"));
    rerender(tree("visible"));
    await userEvent.keyboard("{Escape}");

    expect(mocks.back).toHaveBeenCalledTimes(2);
  });
});

describe("RequestSheet — entrada (Motion)", () => {
  let restoreMedia: () => void = () => {};

  afterEach(() => {
    restoreMedia();
    restoreMedia = () => {};
  });

  function renderMotion() {
    return render(
      <MotionTree>
        <RequestSheet>
          <SheetTitle>Solicitação para Doca 3</SheetTitle>
        </RequestSheet>
      </MotionTree>,
    );
  }

  it("no desktop o painel chega da direita (40px) com fade e para no lugar", async () => {
    restoreMedia = stubMedia({});
    const first = styleOnInsert('[data-slot="sheet-content"]', [
      "transform",
      "opacity",
    ]);
    renderMotion();

    const start = await first;
    expect(translateOf(start.transform ?? "", "X")).toEqual({
      value: 40,
      unit: "px",
    });
    expect(start.opacity).toBe("0");
    await waitFor(() =>
      expect(slot("sheet-content").style.transform).toBe("none"),
    );
  });

  it("no celular o bottom sheet sobe de baixo (40px) com fade", async () => {
    restoreMedia = stubMedia({ mobile: true });
    const first = styleOnInsert('[data-slot="sheet-content"]', [
      "transform",
      "opacity",
    ]);
    renderMotion();

    const start = await first;
    expect(translateOf(start.transform ?? "", "Y")).toEqual({
      value: 40,
      unit: "px",
    });
    expect(start.opacity).toBe("0");
    await waitFor(() =>
      expect(slot("sheet-content").style.transform).toBe("none"),
    );
  });

  it("com movimento reduzido só o fade, nos dois lados", async () => {
    restoreMedia = stubMedia({ reduce: true });
    const first = styleOnInsert('[data-slot="sheet-content"]', [
      "transform",
      "opacity",
    ]);
    renderMotion();

    expect(await first).toEqual({ transform: "", opacity: "0" });
    await waitFor(() => expect(slot("sheet-content").style.opacity).toBe("1"));
    expect(slot("sheet-content").style.transform).toBe("");
  });
});
