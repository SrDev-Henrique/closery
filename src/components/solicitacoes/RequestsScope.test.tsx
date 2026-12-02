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
  parseRequestFilters,
  viewHrefs,
} from "@/features/requests/requestFilters";
import {
  MotionTree,
  recordStyle,
  stubReducedMotion,
} from "../../../test/motion";
import {
  createNavigationHold,
  NavigationHolder,
  RequestsScopeFor,
} from "../../../test/requestsScope";
import {
  ClearRequestFiltersButton,
  RequestsPendingArea,
  useRequestsScope,
} from "./RequestsScope";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, push: mocks.push }),
}));

const SECTOR = "33333333-3333-4333-8333-333333333333";
const TODAY = "2026-11-23";

function filtersFor(params: Record<string, string> = {}) {
  return parseRequestFilters(params, TODAY);
}

function Probe() {
  const {
    filters,
    apply,
    clear,
    showView,
    isPending,
    sheetOpen,
    setSheetOpen,
  } = useRequestsScope();
  return (
    <div>
      <span data-testid="status">{filters.status}</span>
      <span data-testid="busca">{filters.search}</span>
      <span data-testid="visao">{filters.view ?? "nenhuma"}</span>
      <span data-testid="pagina">{filters.page}</span>
      <span data-testid="limite">{filters.limits.requested}</span>
      <span data-testid="parada">{String(filters.stale)}</span>
      <span data-testid="pendente">{String(isPending)}</span>
      <span data-testid="sheet">{String(sheetOpen)}</span>
      <button type="button" onClick={() => apply({ status: "open" })}>
        só abertas
      </button>
      <button type="button" onClick={() => apply({ search: "rede" })}>
        buscar rede
      </button>
      <button type="button" onClick={() => apply({ stale: true })}>
        só paradas
      </button>
      <button type="button" onClick={clear}>
        limpar
      </button>
      <button type="button" onClick={() => showView("table")}>
        ver tabela
      </button>
      <button type="button" onClick={() => setSheetOpen(true)}>
        abrir sheet
      </button>
      <button type="button" onClick={() => setSheetOpen(false)}>
        fechar sheet
      </button>
    </div>
  );
}

const text = (id: string) => screen.getByTestId(id);

describe("RequestsScope", () => {
  beforeEach(() => {
    mocks.replace.mockReset();
    mocks.push.mockReset();
  });

  it("apply: o valor aparece na hora, a URL canônica vai por replace sem rolar a página e a URL vence quando o servidor responde", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <RequestsScopeFor
          filters={filtersFor({ visao: "lista" })}
          sectorParam={SECTOR}
        >
          <Probe />
        </RequestsScopeFor>
      </MotionTree>,
    );

    await user.click(screen.getByRole("button", { name: "só abertas" }));

    expect(text("status")).toHaveTextContent("open");
    expect(text("pendente")).toHaveTextContent("true");
    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(
      `/solicitacoes?visao=lista&status=abertas&setor=${SECTOR}`,
      { scroll: false },
    );
    expect(mocks.push).not.toHaveBeenCalled();

    // O servidor respondeu sem mudar os filtros: a URL (as props) vence o otimista.
    await act(async () => hold.release());
    await waitFor(() => expect(text("pendente")).toHaveTextContent("false"));
    expect(text("status")).toHaveTextContent("all");
  });

  it("apply volta ao começo: limites em 20 e página 1, e leva o setor mas nunca a página ou o limite antigos", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <RequestsScopeFor
          filters={filtersFor({
            visao: "lista",
            mais_solicitada: "40",
            pagina: "3",
          })}
          sectorParam={SECTOR}
        >
          <Probe />
        </RequestsScopeFor>
      </MotionTree>,
    );
    expect(text("pagina")).toHaveTextContent("3");
    expect(text("limite")).toHaveTextContent("40");

    await user.click(screen.getByRole("button", { name: "só abertas" }));

    const href = String(mocks.replace.mock.calls[0]?.[0]);
    expect(href).toBe(
      `/solicitacoes?visao=lista&status=abertas&setor=${SECTOR}`,
    );
    expect(href).not.toContain("pagina");
    expect(href).not.toContain("mais_");
    expect(text("pagina")).toHaveTextContent("1");
    expect(text("limite")).toHaveTextContent("20");
    await act(async () => hold.release());
  });

  it("sem setor na tela (operador) a URL não leva `setor`", async () => {
    const user = userEvent.setup();
    render(
      <MotionTree>
        <RequestsScopeFor filters={filtersFor()}>
          <Probe />
        </RequestsScopeFor>
      </MotionTree>,
    );
    await user.click(screen.getByRole("button", { name: "só abertas" }));
    expect(mocks.replace).toHaveBeenCalledWith("/solicitacoes?status=abertas", {
      scroll: false,
    });
    expect(String(mocks.replace.mock.calls[0]?.[0])).not.toContain("setor");
  });

  it("dois apply seguidos antes da resposta somam os dois filtros (o segundo parte do otimista, não das props)", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <RequestsScopeFor filters={filtersFor({ visao: "lista" })}>
          <Probe />
        </RequestsScopeFor>
      </MotionTree>,
    );

    await user.click(screen.getByRole("button", { name: "só abertas" }));
    await user.click(screen.getByRole("button", { name: "buscar rede" }));

    expect(mocks.replace).toHaveBeenLastCalledWith(
      "/solicitacoes?visao=lista&status=abertas&busca=rede",
      { scroll: false },
    );
    expect(text("status")).toHaveTextContent("open");
    expect(text("busca")).toHaveTextContent("rede");
    await act(async () => hold.release());
  });

  it("clear: volta ao padrão, preserva a visão e o setor, zera a busca e usa replace (nunca push)", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <RequestsScopeFor
          filters={filtersFor({
            visao: "tabela",
            status: "entregue",
            parada: "1",
            busca: "rolos",
            periodo: "30",
            pagina: "2",
          })}
          sectorParam={SECTOR}
        >
          <Probe />
        </RequestsScopeFor>
      </MotionTree>,
    );

    await user.click(screen.getByRole("button", { name: "limpar" }));

    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(
      `/solicitacoes?visao=tabela&setor=${SECTOR}`,
      { scroll: false },
    );
    expect(mocks.push).not.toHaveBeenCalled();
    expect(text("visao")).toHaveTextContent("table");
    expect(text("status")).toHaveTextContent("all");
    expect(text("busca")).toHaveTextContent("");
    expect(text("parada")).toHaveTextContent("false");
    expect(text("pagina")).toHaveTextContent("1");
    await act(async () => hold.release());
  });

  it("clear sem visão na URL (padrão responsivo) não inventa `visao`", async () => {
    const user = userEvent.setup();
    render(
      <MotionTree>
        <RequestsScopeFor
          filters={filtersFor({ busca: "rolos" })}
          sectorParam={SECTOR}
        >
          <Probe />
        </RequestsScopeFor>
      </MotionTree>,
    );
    await user.click(screen.getByRole("button", { name: "limpar" }));
    expect(mocks.replace).toHaveBeenCalledWith(
      `/solicitacoes?setor=${SECTOR}`,
      { scroll: false },
    );
  });

  it("showView: a visão aparece na hora e a navegação é um push com o mesmo href do seletor, mantendo os filtros e zerando a página", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.push.mockImplementation(() => hold.arm());
    const filters = filtersFor({
      visao: "lista",
      status: "abertas",
      pagina: "2",
    });
    render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <RequestsScopeFor filters={filters} sectorParam={SECTOR}>
          <Probe />
        </RequestsScopeFor>
      </MotionTree>,
    );

    await user.click(screen.getByRole("button", { name: "ver tabela" }));

    expect(text("visao")).toHaveTextContent("table");
    expect(text("pendente")).toHaveTextContent("true");
    expect(text("pagina")).toHaveTextContent("1");
    expect(text("status")).toHaveTextContent("open");
    expect(mocks.push).toHaveBeenCalledTimes(1);
    expect(mocks.push).toHaveBeenCalledWith(
      `/solicitacoes?visao=tabela&status=abertas&setor=${SECTOR}`,
    );
    expect(mocks.push).toHaveBeenCalledWith(
      viewHrefs(filters, { sector: SECTOR }).table,
    );
    expect(mocks.replace).not.toHaveBeenCalled();

    await act(async () => hold.release());
    await waitFor(() => expect(text("pendente")).toHaveTextContent("false"));
    expect(text("visao")).toHaveTextContent("list");
  });

  it("o sheet é um só e a navegação não o fecha: aplicar um filtro com ele aberto o mantém aberto", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <RequestsScopeFor filters={filtersFor({ visao: "lista" })}>
          <Probe />
        </RequestsScopeFor>
      </MotionTree>,
    );
    expect(text("sheet")).toHaveTextContent("false");

    await user.click(screen.getByRole("button", { name: "abrir sheet" }));
    expect(text("sheet")).toHaveTextContent("true");

    await user.click(screen.getByRole("button", { name: "só paradas" }));
    await act(async () => hold.release());
    await waitFor(() => expect(text("pendente")).toHaveTextContent("false"));
    expect(text("sheet")).toHaveTextContent("true");

    await user.click(screen.getByRole("button", { name: "fechar sheet" }));
    expect(text("sheet")).toHaveTextContent("false");
  });

  it("começa sem pendência", () => {
    render(
      <MotionTree>
        <RequestsScopeFor filters={filtersFor()}>
          <Probe />
        </RequestsScopeFor>
      </MotionTree>,
    );
    expect(text("pendente")).toHaveTextContent("false");
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("useRequestsScope fora do escopo lança um erro que diz o que faltou", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/RequestsScope/);
    spy.mockRestore();
  });
});

describe("RequestsPendingArea", () => {
  let restoreMedia: () => void = () => {};

  beforeEach(() => {
    mocks.replace.mockReset();
    mocks.push.mockReset();
  });
  afterEach(() => {
    restoreMedia();
  });

  const area = (container: HTMLElement) =>
    container.querySelector<HTMLElement>('[data-slot="requests-pending-area"]');

  function Screen() {
    return (
      <RequestsScopeFor filters={filtersFor({ visao: "lista" })}>
        <Probe />
        <RequestsPendingArea>
          <p>as solicitações</p>
        </RequestsPendingArea>
      </RequestsScopeFor>
    );
  }

  it("no HTML do servidor está opaca, sem data-pending e sem aviso (nada anima na carga)", () => {
    const html = renderToString(<Screen />);
    expect(html).not.toContain("data-pending");
    expect(html).toContain("opacity:1");
    expect(html).toContain("as solicitações");
  });

  it("enquanto a transição está pendente: data-pending, o conteúdo continua na tela, a opacidade vai de 1 a .6 passando por um valor no meio, e volta ao terminar", async () => {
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
      fireEvent.click(screen.getByRole("button", { name: "só abertas" })),
    );

    expect(node).toHaveAttribute("data-pending");
    expect(screen.getByText("as solicitações")).toBeInTheDocument();
    expect(seen[0]).toBe("1");
    expect(seen.at(-1)).toBe("0.6");
    const between = seen.filter((value) => value !== "1" && value !== "0.6");
    expect(between.length).toBeGreaterThan(0);
    expect(
      screen.getByText("Atualizando solicitações", { selector: "span" }),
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
      fireEvent.click(screen.getByRole("button", { name: "só abertas" })),
    );

    expect(seen[0]).toBe("1");
    expect(seen.at(-1)).toBe("0.6");
    expect(seen.every((value) => value === "1" || value === "0.6")).toBe(true);
    await act(async () => hold.release());
  });

  it("a mudança de visão também deixa a área pendente", async () => {
    restoreMedia = stubReducedMotion(false);
    const hold = createNavigationHold();
    mocks.push.mockImplementation(() => hold.arm());
    const { container } = render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <Screen />
      </MotionTree>,
    );
    fireEvent.click(screen.getByRole("button", { name: "ver tabela" }));
    await waitFor(() =>
      expect(area(container)).toHaveAttribute("data-pending"),
    );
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

describe("ClearRequestFiltersButton", () => {
  beforeEach(() => {
    mocks.replace.mockReset();
    mocks.push.mockReset();
  });

  function withFilters(variant: "text" | "pill") {
    return render(
      <MotionTree>
        <RequestsScopeFor
          filters={filtersFor({ visao: "lista", status: "abertas" })}
          sectorParam={SECTOR}
        >
          <ClearRequestFiltersButton variant={variant} />
        </RequestsScopeFor>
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
  ] as const)("%s: clicar chama replace uma vez com o padrão, a visão e o setor", async (variant) => {
    withFilters(variant);
    await userEvent.click(
      screen.getByRole("button", { name: "Limpar filtros" }),
    );
    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(
      `/solicitacoes?visao=lista&setor=${SECTOR}`,
      { scroll: false },
    );
    expect(mocks.push).not.toHaveBeenCalled();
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
