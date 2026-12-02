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

import { TooltipProvider } from "@/components/ui/tooltip";
import {
  SEARCH_DEBOUNCE_MS,
  SEARCH_MAX_LENGTH,
} from "@/features/requests/limits";
import { parseRequestFilters } from "@/features/requests/requestFilters";
import {
  createNavigationHold,
  NavigationHolder,
  RequestsScopeFor,
} from "../../../test/requestsScope";
import { RequestSearch } from "./RequestSearch";
import { useRequestsScope } from "./RequestsScope";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, push: mocks.push }),
}));

const SECTOR = "33333333-3333-4333-8333-333333333333";
const TODAY = "2026-11-23";

function Probe() {
  const { filters, apply } = useRequestsScope();
  return (
    <div>
      <span data-testid="busca">{filters.search}</span>
      <button type="button" onClick={() => apply({ search: "" })}>
        limpar de fora
      </button>
      <button type="button" onClick={() => apply({ search: "fita" })}>
        buscar de fora
      </button>
    </div>
  );
}

function renderSearch(
  params: Record<string, string> = { visao: "lista" },
  sector: string | null = SECTOR,
) {
  const hold = createNavigationHold();
  mocks.replace.mockImplementation(() => hold.arm());
  render(
    <TooltipProvider>
      <NavigationHolder hold={hold} />
      <RequestsScopeFor
        filters={parseRequestFilters(params, TODAY)}
        sectorParam={sector}
      >
        <RequestSearch />
        <Probe />
      </RequestsScopeFor>
    </TooltipProvider>,
  );
  return hold;
}

const input = () => screen.getByRole("searchbox", { name: "Busca" });
const typeText = (value: string) =>
  fireEvent.change(input(), { target: { value } });
const wait = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });
const lastBusca = () => {
  const href = String(mocks.replace.mock.calls.at(-1)?.[0]);
  return new URL(href, "http://closery.test").searchParams.get("busca");
};

describe("RequestSearch — estrutura", () => {
  beforeEach(() => {
    mocks.replace.mockReset();
  });

  it("é um campo de busca com nome Busca, o placeholder do protótipo, limite de 80 e sem autocompletar; começa com o valor da URL", () => {
    renderSearch({ visao: "lista", busca: "rolos" });
    const field = input();
    expect(field).toHaveAttribute("type", "search");
    expect(field).toHaveAttribute("placeholder", "Descrição ou destino");
    expect(field).toHaveAttribute("maxlength", String(SEARCH_MAX_LENGTH));
    expect(field).toHaveAttribute("autocomplete", "off");
    expect(field).toHaveValue("rolos");
  });

  it("sem busca na URL o campo começa vazio e não há X", () => {
    renderSearch();
    expect(input()).toHaveValue("");
    expect(screen.queryByRole("button", { name: "Limpar busca" })).toBeNull();
  });

  it("a pílula é 300×44 no desktop e 100%×48 no celular, em card; o campo tem 15px e 16px no celular (o iOS não dá zoom)", () => {
    renderSearch();
    const pill = document.querySelector('[data-slot="request-search"]');
    expect(pill).toHaveClass(
      "h-11",
      "w-[300px]",
      "max-md:h-12",
      "max-md:w-full",
      "rounded-full",
      "bg-card",
    );
    expect(input()).toHaveClass("text-[15px]", "max-md:text-base");
    const icon = pill?.querySelector("svg");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toHaveClass("size-[17px]", "text-muted-foreground");
  });

  it("o rótulo e o campo esticam na vertical: o alvo de toque é a altura toda da pílula", () => {
    renderSearch();
    expect(input().closest("label")).toHaveClass("self-stretch");
    expect(input()).toHaveClass("self-stretch");
  });

  it("className do pai se soma à pílula", () => {
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <TooltipProvider>
        <RequestsScopeFor filters={parseRequestFilters({}, TODAY)}>
          <RequestSearch className="mb-2" />
        </RequestsScopeFor>
      </TooltipProvider>,
    );
    expect(document.querySelector('[data-slot="request-search"]')).toHaveClass(
      "mb-2",
      "h-11",
    );
  });

  it("o X de limpar tem 28px no desktop e 44px de área no celular, com o círculo de 28 por dentro e o ícone decorativo", () => {
    renderSearch({ visao: "lista", busca: "rolos" });
    const clear = screen.getByRole("button", { name: "Limpar busca" });
    expect(clear).toHaveClass("size-7", "max-md:size-11");
    expect(clear).toHaveAttribute("type", "button");
    const circle = clear.querySelector("span");
    expect(circle).toHaveClass("size-7", "rounded-full", "bg-accent");
    expect(clear.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("o HTML do servidor já traz o valor da URL e não quebra sem navegador (nada de largura nem matchMedia no render)", () => {
    const html = renderToString(
      <TooltipProvider>
        <RequestsScopeFor
          filters={parseRequestFilters({ busca: "rolos" }, TODAY)}
        >
          <RequestSearch />
        </RequestsScopeFor>
      </TooltipProvider>,
    );
    expect(html).toContain('value="rolos"');
    expect(html).not.toContain("autofocus");
  });
});

describe("RequestSearch — digitar", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mocks.replace.mockReset();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("não navega antes da pausa e navega uma vez depois dela, com replace, sem rolar a página e levando a visão e o setor", () => {
    renderSearch();
    typeText("rede");
    wait(SEARCH_DEBOUNCE_MS - 1);
    expect(mocks.replace).not.toHaveBeenCalled();

    wait(1);
    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(
      `/solicitacoes?visao=lista&busca=rede&setor=${SECTOR}`,
      { scroll: false },
    );
    expect(mocks.push).not.toHaveBeenCalled();
    expect(screen.getByTestId("busca")).toHaveTextContent("rede");
  });

  it("digitar de novo reinicia a pausa: só a última busca vai", () => {
    renderSearch();
    typeText("re");
    wait(200);
    typeText("rede");
    wait(200);
    expect(mocks.replace).not.toHaveBeenCalled();
    wait(100);
    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(lastBusca()).toBe("rede");
  });

  it("a busca soma com os outros filtros e volta à primeira página", () => {
    renderSearch({
      visao: "lista",
      status: "abertas",
      mais_solicitada: "40",
      pagina: "2",
    });
    typeText("rede");
    wait(SEARCH_DEBOUNCE_MS);
    expect(mocks.replace).toHaveBeenCalledWith(
      `/solicitacoes?visao=lista&status=abertas&busca=rede&setor=${SECTOR}`,
      { scroll: false },
    );
  });

  it("normaliza antes de enviar: espaços repetidos e nas pontas", () => {
    renderSearch();
    typeText("  Fita   azul ");
    wait(SEARCH_DEBOUNCE_MS);
    expect(lastBusca()).toBe("Fita azul");
  });

  it("só espaços não navega (a busca normalizada continua vazia)", () => {
    renderSearch();
    typeText("     ");
    wait(SEARCH_DEBOUNCE_MS * 3);
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("acima do limite, o que vai à URL é cortado em 80 caracteres", () => {
    renderSearch();
    typeText("a".repeat(SEARCH_MAX_LENGTH + 20));
    wait(SEARCH_DEBOUNCE_MS);
    expect(lastBusca()).toHaveLength(SEARCH_MAX_LENGTH);
  });

  it("no mount, com busca na URL, não navega (nada a enviar)", () => {
    renderSearch({ visao: "lista", busca: "rolos" });
    wait(SEARCH_DEBOUNCE_MS * 3);
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("voltar ao texto que já está na URL não navega", () => {
    renderSearch({ visao: "lista", busca: "rolos" });
    typeText("rolo");
    typeText("rolos");
    wait(SEARCH_DEBOUNCE_MS * 3);
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("Enter envia na hora e a pausa não envia de novo", () => {
    renderSearch();
    typeText("rede");
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(lastBusca()).toBe("rede");

    wait(SEARCH_DEBOUNCE_MS * 3);
    expect(mocks.replace).toHaveBeenCalledTimes(1);
  });

  it("Enter sem mudança não navega", () => {
    renderSearch({ visao: "lista", busca: "rolos" });
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("o X aparece com texto, limpa na hora (sem esperar a pausa), esvazia o campo e devolve o foco a ele", () => {
    renderSearch({ visao: "lista", busca: "rolos" });
    fireEvent.click(screen.getByRole("button", { name: "Limpar busca" }));

    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(
      `/solicitacoes?visao=lista&setor=${SECTOR}`,
      { scroll: false },
    );
    expect(input()).toHaveValue("");
    expect(input()).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Limpar busca" })).toBeNull();
    expect(screen.getByTestId("busca")).toHaveTextContent("");
  });

  it("o X cancela a pausa pendente: quem digitou e desistiu não navega", () => {
    renderSearch();
    typeText("rede");
    fireEvent.click(screen.getByRole("button", { name: "Limpar busca" }));
    wait(SEARCH_DEBOUNCE_MS * 3);
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(input()).toHaveValue("");
  });

  it("uma busca que mudou por fora (Limpar filtros, a pílula) esvazia ou troca o campo", () => {
    renderSearch({ visao: "lista", busca: "rolos" });
    expect(input()).toHaveValue("rolos");

    fireEvent.click(screen.getByRole("button", { name: "limpar de fora" }));
    expect(input()).toHaveValue("");

    fireEvent.click(screen.getByRole("button", { name: "buscar de fora" }));
    expect(input()).toHaveValue("fita");
  });

  it("o espaço que acabou de ser digitado não é apagado quando o otimista chega normalizado", () => {
    renderSearch();
    typeText("rede ");
    wait(SEARCH_DEBOUNCE_MS);
    expect(lastBusca()).toBe("rede");
    expect(screen.getByTestId("busca")).toHaveTextContent("rede");
    expect(input()).toHaveValue("rede ");
  });

  it("se a URL volta ao que era (a navegação não pegou), o campo volta junto e não tenta de novo em loop", async () => {
    const hold = renderSearch();
    typeText("rede");
    wait(SEARCH_DEBOUNCE_MS);
    expect(mocks.replace).toHaveBeenCalledTimes(1);

    await act(async () => hold.release());
    wait(SEARCH_DEBOUNCE_MS * 3);
    expect(input()).toHaveValue("");
    expect(mocks.replace).toHaveBeenCalledTimes(1);
  });
});

describe("RequestSearch — tooltip e teclado do X", () => {
  beforeEach(() => {
    mocks.replace.mockReset();
  });

  it("o X (só ícone) tem tooltip 'Limpar busca' além do aria-label", async () => {
    const user = userEvent.setup();
    renderSearch({ visao: "lista", busca: "rolos" });
    await user.hover(screen.getByRole("button", { name: "Limpar busca" }));
    await waitFor(() =>
      expect(
        document.querySelector("[data-slot=tooltip-content]"),
      ).toHaveTextContent("Limpar busca"),
    );
  });

  it("Tab vai do campo ao X e Enter no X limpa", async () => {
    const user = userEvent.setup();
    renderSearch({ visao: "lista", busca: "rolos" });
    await user.click(input());
    await user.tab();
    expect(screen.getByRole("button", { name: "Limpar busca" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(input()).toHaveValue("");
  });
});
