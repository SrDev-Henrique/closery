import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  type HistoryFilters,
  parseHistoryFilters,
} from "@/features/handovers/historyFilters";
import {
  createNavigationHold,
  NavigationHolder,
  ScopeFor,
} from "../../../test/historyScope";
import {
  MotionTree,
  recordStyle,
  stubReducedMotion,
} from "../../../test/motion";
import {
  ClearFiltersButton,
  HistoryPendingArea,
  useHistoryScope,
} from "./HistoryScope";

const mocks = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
}));

const SECTOR = "33333333-3333-4333-8333-333333333333";
const SHIFT = "11111111-1111-4111-8111-111111111111";
const DEFAULTS: HistoryFilters = parseHistoryFilters({}, "2026-11-21");

function Probe() {
  const { filters, apply, clear, isPending } = useHistoryScope();
  return (
    <div>
      <span data-testid="situacao">{filters.situation}</span>
      <span data-testid="periodo">{filters.period}</span>
      <span data-testid="turno">{filters.shiftId ?? "nenhum"}</span>
      <span data-testid="pendente">{String(isPending)}</span>
      <button type="button" onClick={() => apply({ situation: "missing" })}>
        sem passagem
      </button>
      <button type="button" onClick={() => apply({ period: "30" })}>
        30 dias
      </button>
      <button type="button" onClick={() => apply({ shiftId: SHIFT })}>
        turno
      </button>
      <button type="button" onClick={clear}>
        limpar
      </button>
    </div>
  );
}

const text = (id: string) => screen.getByTestId(id);

describe("HistoryScope", () => {
  let restoreMedia: () => void = () => {};

  beforeEach(() => {
    mocks.replace.mockReset();
    restoreMedia = stubReducedMotion(false);
  });
  afterEach(() => {
    restoreMedia();
  });

  it("o valor aparece na hora, a navegação usa replace com a URL canônica e a URL vence quando o servidor responde", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <ScopeFor filters={DEFAULTS} sectorParam={SECTOR}>
          <Probe />
        </ScopeFor>
      </MotionTree>,
    );

    await user.click(screen.getByRole("button", { name: "sem passagem" }));

    expect(text("situacao")).toHaveTextContent("missing");
    expect(text("pendente")).toHaveTextContent("true");
    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(
      `/passagens?situacao=sem-passagem&setor=${SECTOR}`,
    );

    // O servidor respondeu sem mudar os filtros: a URL (as props) vence o otimista.
    await act(async () => hold.release());
    await waitFor(() => expect(text("pendente")).toHaveTextContent("false"));
    expect(text("situacao")).toHaveTextContent("all");
  });

  it("não leva a página nem o setor quando não há setor: a URL volta à primeira página", async () => {
    const user = userEvent.setup();
    render(
      <MotionTree>
        <ScopeFor filters={DEFAULTS}>
          <Probe />
        </ScopeFor>
      </MotionTree>,
    );
    await user.click(screen.getByRole("button", { name: "sem passagem" }));
    expect(mocks.replace).toHaveBeenCalledWith(
      "/passagens?situacao=sem-passagem",
    );
    expect(String(mocks.replace.mock.calls[0]?.[0])).not.toContain("pagina");
  });

  it("dois apply seguidos antes da resposta somam os dois filtros (o segundo parte do otimista, não das props)", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <ScopeFor filters={DEFAULTS}>
          <Probe />
        </ScopeFor>
      </MotionTree>,
    );

    await user.click(screen.getByRole("button", { name: "30 dias" }));
    await user.click(screen.getByRole("button", { name: "turno" }));

    expect(mocks.replace).toHaveBeenLastCalledWith(
      `/passagens?periodo=30&turno=${SHIFT}`,
    );
    expect(text("periodo")).toHaveTextContent("30");
    expect(text("turno")).toHaveTextContent(SHIFT);
    await act(async () => hold.release());
  });

  it("limpar volta ao padrão, preserva o setor e usa replace (nunca push)", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <ScopeFor
          filters={{
            ...DEFAULTS,
            period: "30",
            situation: "missing",
            shiftId: SHIFT,
          }}
          sectorParam={SECTOR}
        >
          <Probe />
        </ScopeFor>
      </MotionTree>,
    );

    await user.click(screen.getByRole("button", { name: "limpar" }));

    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(`/passagens?setor=${SECTOR}`);
    expect(text("periodo")).toHaveTextContent("7");
    expect(text("situacao")).toHaveTextContent("all");
    expect(text("turno")).toHaveTextContent("nenhum");
    await act(async () => hold.release());
  });

  it("useHistoryScope fora do escopo lança um erro que diz o que faltou", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/HistoryScope/);
    spy.mockRestore();
  });
});

describe("HistoryPendingArea", () => {
  let restoreMedia: () => void = () => {};

  beforeEach(() => {
    mocks.replace.mockReset();
  });
  afterEach(() => {
    restoreMedia();
  });

  const area = (container: HTMLElement) =>
    container.querySelector<HTMLElement>('[data-slot="history-pending-area"]');

  function Screen() {
    return (
      <ScopeFor filters={DEFAULTS}>
        <Probe />
        <HistoryPendingArea>
          <p>a lista</p>
        </HistoryPendingArea>
      </ScopeFor>
    );
  }

  it("no HTML do servidor está opaca, sem data-pending e sem aviso (nada anima na carga)", () => {
    const html = renderToString(<Screen />);
    expect(html).not.toContain("data-pending");
    expect(html).toContain("opacity:1");
    expect(html).toContain("a lista");
  });

  it("enquanto a transição está pendente: data-pending, a lista continua na tela, opacidade vai de 1 a .6 passando por um valor no meio, e volta ao terminar", async () => {
    restoreMedia = stubReducedMotion(false);
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    const { container } = render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <Screen />
      </MotionTree>,
    );
    const node = area(container) as HTMLElement;
    expect(node).not.toHaveAttribute("data-pending");
    expect(node.style.opacity).toBe("1");

    const seen = await recordStyle(node, "opacity", 500, () =>
      fireEvent.click(screen.getByRole("button", { name: "30 dias" })),
    );

    expect(node).toHaveAttribute("data-pending");
    expect(screen.getByText("a lista")).toBeInTheDocument();
    expect(seen[0]).toBe("1");
    expect(seen.at(-1)).toBe("0.6");
    const between = seen.filter((value) => value !== "1" && value !== "0.6");
    expect(between.length).toBeGreaterThan(0);
    expect(
      screen.getByText("Atualizando histórico", { selector: "span" }),
    ).toBeInTheDocument();

    await act(async () => hold.release());
    await waitFor(() => expect(node).not.toHaveAttribute("data-pending"));
    await waitFor(() => expect(node.style.opacity).toBe("1"));
  });

  it("com movimento reduzido a opacidade troca na hora: só o primeiro e o último valor", async () => {
    restoreMedia = stubReducedMotion(true);
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    const { container } = render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <Screen />
      </MotionTree>,
    );
    const node = area(container) as HTMLElement;

    const seen = await recordStyle(node, "opacity", 300, () =>
      fireEvent.click(screen.getByRole("button", { name: "30 dias" })),
    );

    expect(seen[0]).toBe("1");
    expect(seen.at(-1)).toBe("0.6");
    expect(seen.every((value) => value === "1" || value === "0.6")).toBe(true);
    await act(async () => hold.release());
  });

  it("sem pendência o aviso fica vazio (a região existe antes da mudança)", () => {
    restoreMedia = stubReducedMotion(false);
    render(
      <MotionTree>
        <Screen />
      </MotionTree>,
    );
    const live = document.querySelector('[aria-live="polite"]');
    expect(live).not.toBeNull();
    expect(live).toHaveTextContent("");
  });
});

describe("ClearFiltersButton", () => {
  beforeEach(() => {
    mocks.replace.mockReset();
  });

  function withFilters(variant: "text" | "pill") {
    return render(
      <MotionTree>
        <ScopeFor
          filters={{ ...DEFAULTS, situation: "missing" }}
          sectorParam={SECTOR}
        >
          <ClearFiltersButton variant={variant} />
        </ScopeFor>
      </MotionTree>,
    );
  }

  it("variante text: botão (não link) de 44px, X de 14px, muted-foreground com hover foreground", () => {
    withFilters("text");
    const button = screen.getByRole("button", { name: "Limpar filtros" });
    expect(screen.queryByRole("link", { name: "Limpar filtros" })).toBeNull();
    expect(button).toHaveClass(
      "h-11",
      "gap-1.5",
      "px-3.5",
      "text-muted-foreground",
      "hover:text-foreground",
      "focus-visible:outline-solid",
    );
    const icon = button.querySelector("svg");
    expect(icon).toHaveClass("size-3.5");
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });

  it("variante pill: botão primário de 48px do vazio", () => {
    withFilters("pill");
    const button = screen.getByRole("button", { name: "Limpar filtros" });
    expect(button).toHaveClass("h-12", "bg-primary");
    expect(button).toHaveAttribute("type", "button");
  });

  it.each([
    "text",
    "pill",
  ] as const)("%s: clicar chama replace uma vez com o padrão e o setor", async (variant) => {
    withFilters(variant);
    await userEvent.click(
      screen.getByRole("button", { name: "Limpar filtros" }),
    );
    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(`/passagens?setor=${SECTOR}`);
  });

  it("funciona pelo teclado (Enter)", async () => {
    const user = userEvent.setup();
    withFilters("text");
    await user.tab();
    expect(
      screen.getByRole("button", { name: "Limpar filtros" }),
    ).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(mocks.replace).toHaveBeenCalledTimes(1);
  });
});
