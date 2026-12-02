import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { addDays } from "@/features/handovers/saoPaulo";
import type { RequestFilterChoices } from "@/features/requests/filterOptions";
import {
  defaultRequestFilters,
  parseRequestFilters,
  type RequestFilters,
} from "@/features/requests/requestFilters";
import {
  createNavigationHold,
  NavigationHolder,
} from "../../../test/historyScope";
import { RequestFiltersSheet, type SeeTotal } from "./RequestFiltersSheet";
import { RequestsScope, useRequestsScope } from "./RequestsScope";

const mocks = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
}));

const TODAY = "2026-11-23";
const DOCA = "11111111-1111-4111-8111-111111111111";
const ANTIGO = "22222222-2222-4222-8222-222222222222";
const REDE = "33333333-3333-4333-8333-333333333333";
const CINTA = "44444444-4444-4444-8444-444444444444";
const FITA_ULD = "55555555-5555-4555-8555-555555555555";
const FITA_RAMPA = "66666666-6666-4666-8666-666666666666";

const CHOICES: RequestFilterChoices = {
  destinations: [
    { id: DOCA, name: "Doca 3", active: true },
    { id: ANTIGO, name: "Galpão Velho", active: false },
  ],
  creators: [
    { id: "ana", name: "Ana Teste" },
    { id: "bruno", name: "Bruno Teste" },
  ],
  items: [
    { id: REDE, name: "Rede de proteção", unit: "rede", sectorName: "ULD" },
    { id: CINTA, name: "Cinta", unit: "peça", sectorName: "ULD" },
  ],
  allSectors: false,
};

type Setup = {
  filters?: RequestFilters;
  choices?: RequestFilterChoices;
  seeTotal?: SeeTotal;
  extras?: { sector?: string };
};

function OpenButton() {
  const { setSheetOpen } = useRequestsScope();
  return (
    <button type="button" onClick={() => setSheetOpen(true)}>
      Abrir filtros
    </button>
  );
}

function tree({
  filters = defaultRequestFilters(),
  choices = CHOICES,
  seeTotal = 17,
  extras = {},
}: Setup = {}) {
  return (
    <TooltipProvider>
      <RequestsScope filters={filters} extras={extras}>
        <OpenButton />
        <RequestFiltersSheet
          choices={choices}
          seeTotal={seeTotal}
          today={TODAY}
        />
      </RequestsScope>
    </TooltipProvider>
  );
}

async function openSheet(setup: Setup = {}) {
  const view = render(tree(setup));
  await userEvent.click(screen.getByRole("button", { name: "Abrir filtros" }));
  await screen.findByRole("dialog", { name: "Filtros das solicitações" });
  return {
    ...view,
    showUrl: (filters: RequestFilters) =>
      view.rerender(tree({ ...setup, filters })),
  };
}

const group = (name: string) => screen.getByRole("radiogroup", { name });
const radiosOf = (name: string) => within(group(name)).getAllByRole("radio");
const radio = (groupName: string, name: string) =>
  within(group(groupName)).getByRole("radio", { name });
const checked = (element: HTMLElement) =>
  element.getAttribute("aria-checked") === "true";

describe("RequestFiltersSheet", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.replace.mockReset();
  });

  it("começa fechado; o escopo abre com o título 'Filtros', as seis seções e o 'Ver N'", async () => {
    render(tree());
    expect(screen.queryByRole("dialog")).toBeNull();

    await userEvent.click(
      screen.getByRole("button", { name: "Abrir filtros" }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: "Filtros das solicitações",
    });
    expect(within(dialog).getByText("Filtros")).toBeInTheDocument();
    for (const name of [
      "Status",
      "Período",
      "Entregue em",
      "Destino",
      "Quem criou",
      "Item",
    ]) {
      expect(
        within(dialog).getByRole("radiogroup", { name }),
      ).toBeInTheDocument();
    }
    expect(
      within(dialog).getByRole("switch", { name: "Só as paradas" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Ver 17 solicitações" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Aplicar filtros" }),
    ).toBeNull();
  });

  it("os rótulos de seção são mono de 12px, em caixa alta pela CSS, na ordem do protótipo", async () => {
    await openSheet();

    const titles = [...document.querySelectorAll("span.font-mono")].map(
      (node) => node.textContent,
    );
    expect(titles).toEqual([
      "Status",
      "Período",
      "Entregue em",
      "Destino",
      "Quem criou",
      "Item",
    ]);
    for (const node of document.querySelectorAll("span.font-mono")) {
      expect(node).toHaveClass("text-[12px]", "leading-none", "uppercase");
    }
  });

  it("nunca começa em branco: cada seção abre no padrão marcado", async () => {
    await openSheet();

    expect(checked(radio("Status", "Todos os status"))).toBe(true);
    expect(
      screen.getByRole("switch", { name: "Só as paradas" }),
    ).toHaveAttribute("aria-checked", "false");
    expect(checked(radio("Período", "Todo o período"))).toBe(true);
    expect(checked(radio("Entregue em", "Qualquer data"))).toBe(true);
    expect(checked(radio("Destino", "Todos os destinos"))).toBe(true);
    expect(checked(radio("Quem criou", "Todas as pessoas"))).toBe(true);
    expect(checked(radio("Item", "Todos os itens"))).toBe(true);
    expect(screen.queryByLabelText("De")).toBeNull();
    expect(screen.queryByLabelText("Entregue de")).toBeNull();
  });

  it("os valores da URL chegam marcados", async () => {
    await openSheet({
      filters: parseRequestFilters(
        {
          status: "nao-canceladas",
          parada: "1",
          periodo: "30",
          entrega: "7",
          destino: DOCA,
          criador: "ana",
          item: REDE,
        },
        TODAY,
      ),
    });

    expect(checked(radio("Status", "Não canceladas"))).toBe(true);
    expect(
      screen.getByRole("switch", { name: "Só as paradas" }),
    ).toHaveAttribute("aria-checked", "true");
    expect(checked(radio("Período", "Últimos 30 dias"))).toBe(true);
    expect(checked(radio("Entregue em", "Últimos 7 dias"))).toBe(true);
    expect(checked(radio("Destino", "Doca 3"))).toBe(true);
    expect(checked(radio("Quem criou", "Ana Teste"))).toBe(true);
    expect(checked(radio("Item", "Rede de proteção (rede)"))).toBe(true);
  });

  it("as opções são escolhas fechadas, com os rótulos do contrato", async () => {
    await openSheet();

    const texts = (name: string) =>
      radiosOf(name).map((node) => node.textContent);
    expect(texts("Status")).toEqual([
      "Todos os status",
      "Abertas",
      "Não canceladas",
      "Solicitada",
      "Em separação / Trânsito",
      "Entregue",
      "Cancelada",
    ]);
    expect(texts("Período")).toEqual([
      "Todo",
      "7 dias",
      "30 dias",
      "Intervalo",
    ]);
    expect(texts("Entregue em")).toEqual([
      "Qualquer",
      "7 dias",
      "30 dias",
      "Intervalo",
    ]);
    expect(texts("Destino")).toEqual([
      "Todos os destinos",
      "Doca 3",
      "Galpão Velho (inativo)",
      "Outro",
    ]);
    expect(texts("Quem criou")).toEqual([
      "Todas as pessoas",
      "Ana Teste",
      "Bruno Teste",
    ]);
    expect(texts("Item")).toEqual([
      "Todos os itens",
      "Rede de proteção (rede)",
      "Cinta (peça)",
    ]);
  });

  it("escolher um status aplica na hora com replace (nunca push, nunca 'Aplicar')", async () => {
    await openSheet();

    await userEvent.click(radio("Status", "Entregue"));

    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith(
      "/solicitacoes?status=entregue",
      { scroll: false },
    );
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("'Só as paradas' liga e desliga o filtro na URL", async () => {
    const view = await openSheet();

    await userEvent.click(
      screen.getByRole("switch", { name: "Só as paradas" }),
    );
    expect(mocks.replace).toHaveBeenLastCalledWith("/solicitacoes?parada=1", {
      scroll: false,
    });

    view.showUrl(parseRequestFilters({ parada: "1" }, TODAY));
    await userEvent.click(
      screen.getByRole("switch", { name: "Só as paradas" }),
    );
    expect(mocks.replace).toHaveBeenLastCalledWith("/solicitacoes", {
      scroll: false,
    });
  });

  it("Período: 7 dias vai para a URL e 'Todo' a limpa", async () => {
    const view = await openSheet();

    await userEvent.click(radio("Período", "Últimos 7 dias"));
    expect(mocks.replace).toHaveBeenLastCalledWith("/solicitacoes?periodo=7", {
      scroll: false,
    });

    view.showUrl(parseRequestFilters({ periodo: "7" }, TODAY));
    await userEvent.click(radio("Período", "Todo o período"));
    expect(mocks.replace).toHaveBeenLastCalledWith("/solicitacoes", {
      scroll: false,
    });
  });

  it("Período em Intervalo aplica a última semana e abre os cartões De e Até já preenchidos", async () => {
    const view = await openSheet();
    expect(screen.queryByLabelText("De")).toBeNull();

    await userEvent.click(radio("Período", "Intervalo"));
    expect(mocks.replace).toHaveBeenLastCalledWith(
      "/solicitacoes?periodo=intervalo&de=2026-11-17&ate=2026-11-23",
      { scroll: false },
    );

    view.showUrl(
      parseRequestFilters(
        { periodo: "intervalo", de: "2026-11-17", ate: "2026-11-23" },
        TODAY,
      ),
    );
    expect(screen.getByLabelText("De")).toHaveValue("2026-11-17");
    expect(screen.getByLabelText("Até")).toHaveValue("2026-11-23");
  });

  it("o Intervalo não tem teto de 93 dias (200 dias vão para a URL)", async () => {
    await openSheet({
      filters: parseRequestFilters(
        { periodo: "intervalo", de: "2026-11-17", ate: TODAY },
        TODAY,
      ),
    });
    const from = addDays(TODAY, -200);

    fireEvent.change(screen.getByLabelText("De"), { target: { value: from } });
    fireEvent.blur(screen.getByLabelText("De"));

    expect(mocks.replace).toHaveBeenLastCalledWith(
      `/solicitacoes?periodo=intervalo&de=${from}&ate=${TODAY}`,
      { scroll: false },
    );
  });

  it("Entregue em: 7 dias e Intervalo (com os rótulos Entregue de e Entregue até)", async () => {
    const view = await openSheet();

    await userEvent.click(radio("Entregue em", "Últimos 7 dias"));
    expect(mocks.replace).toHaveBeenLastCalledWith("/solicitacoes?entrega=7", {
      scroll: false,
    });

    await userEvent.click(radio("Entregue em", "Intervalo"));
    expect(mocks.replace).toHaveBeenLastCalledWith(
      "/solicitacoes?entrega=intervalo&entrega_de=2026-11-17&entrega_ate=2026-11-23",
      { scroll: false },
    );

    view.showUrl(
      parseRequestFilters(
        {
          entrega: "intervalo",
          entrega_de: "2026-11-17",
          entrega_ate: "2026-11-23",
        },
        TODAY,
      ),
    );
    expect(screen.getByLabelText("Entregue de")).toHaveValue("2026-11-17");
    expect(screen.getByLabelText("Entregue até")).toHaveValue("2026-11-23");
    // Os cartões do período de criação continuam fechados.
    expect(screen.queryByLabelText("De")).toBeNull();
  });

  it("os dois intervalos convivem, cada um com os próprios campos", async () => {
    await openSheet({
      filters: parseRequestFilters(
        {
          periodo: "intervalo",
          de: "2026-11-01",
          ate: "2026-11-05",
          entrega: "intervalo",
          entrega_de: "2026-11-10",
          entrega_ate: "2026-11-12",
        },
        TODAY,
      ),
    });

    expect(screen.getByLabelText("De")).toHaveValue("2026-11-01");
    expect(screen.getByLabelText("Até")).toHaveValue("2026-11-05");
    expect(screen.getByLabelText("Entregue de")).toHaveValue("2026-11-10");
    expect(screen.getByLabelText("Entregue até")).toHaveValue("2026-11-12");
  });

  it("Destino: escolhe a lista, o inativo e 'Outro'; 'Todos os destinos' tira o filtro", async () => {
    const view = await openSheet();

    await userEvent.click(radio("Destino", "Doca 3"));
    expect(mocks.replace).toHaveBeenLastCalledWith(
      `/solicitacoes?destino=${DOCA}`,
      { scroll: false },
    );
    await userEvent.click(radio("Destino", "Galpão Velho (inativo)"));
    expect(mocks.replace).toHaveBeenLastCalledWith(
      `/solicitacoes?destino=${ANTIGO}`,
      { scroll: false },
    );
    await userEvent.click(radio("Destino", "Outro"));
    expect(mocks.replace).toHaveBeenLastCalledWith(
      "/solicitacoes?destino=outro",
      { scroll: false },
    );

    view.showUrl(parseRequestFilters({ destino: "outro" }, TODAY));
    await userEvent.click(radio("Destino", "Todos os destinos"));
    expect(mocks.replace).toHaveBeenLastCalledWith("/solicitacoes", {
      scroll: false,
    });
  });

  it("Quem criou: o chip aplica o criador; 'Todas as pessoas' tira", async () => {
    const view = await openSheet();

    await userEvent.click(radio("Quem criou", "Bruno Teste"));
    expect(mocks.replace).toHaveBeenLastCalledWith(
      "/solicitacoes?criador=bruno",
      { scroll: false },
    );

    view.showUrl(parseRequestFilters({ criador: "bruno" }, TODAY));
    await userEvent.click(radio("Quem criou", "Todas as pessoas"));
    expect(mocks.replace).toHaveBeenLastCalledWith("/solicitacoes", {
      scroll: false,
    });
  });

  it("Item: escolhe e tira; sem itens a seção não existe", async () => {
    const view = await openSheet();

    await userEvent.click(radio("Item", "Cinta (peça)"));
    expect(mocks.replace).toHaveBeenLastCalledWith(
      `/solicitacoes?item=${CINTA}`,
      { scroll: false },
    );

    view.showUrl(parseRequestFilters({ item: CINTA }, TODAY));
    await userEvent.click(radio("Item", "Todos os itens"));
    expect(mocks.replace).toHaveBeenLastCalledWith("/solicitacoes", {
      scroll: false,
    });
    view.unmount();

    await openSheet({ choices: { ...CHOICES, items: [] } });
    expect(screen.queryByRole("radiogroup", { name: "Item" })).toBeNull();
    expect(
      screen.getByRole("radiogroup", { name: "Status" }),
    ).toBeInTheDocument();
  });

  it("em 'Todos os setores' o item de mesmo nome em dois setores ganha o setor; num setor só, não", async () => {
    const twins = [
      { id: FITA_ULD, name: "Fita", unit: "rolo", sectorName: "ULD" },
      { id: FITA_RAMPA, name: "Fita", unit: "rolo", sectorName: "Rampa" },
      { id: CINTA, name: "Cinta", unit: "peça", sectorName: "ULD" },
    ];
    const view = await openSheet({
      choices: { ...CHOICES, items: twins, allSectors: true },
    });

    expect(radiosOf("Item").map((node) => node.textContent)).toEqual([
      "Todos os itens",
      "Fita (rolo) · ULD",
      "Fita (rolo) · Rampa",
      "Cinta (peça)",
    ]);
    view.unmount();

    await openSheet({
      choices: { ...CHOICES, items: twins, allSectors: false },
    });
    expect(radiosOf("Item").map((node) => node.textContent)).toEqual([
      "Todos os itens",
      "Fita (rolo)",
      "Fita (rolo)",
      "Cinta (peça)",
    ]);
  });

  it("'Limpar' fica desativado sem filtro (focável, não navega) e a busca não conta (SO-D2)", async () => {
    await openSheet({
      filters: { ...defaultRequestFilters(), search: "rede" },
    });

    const clear = screen.getByRole("button", { name: "Limpar" });
    expect(clear).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(clear);
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("'Limpar' com filtro volta ao padrão por replace e preserva visão e setor", async () => {
    await openSheet({
      filters: parseRequestFilters(
        { visao: "lista", status: "abertas", parada: "1" },
        TODAY,
      ),
      extras: { sector: "abc" },
    });

    await userEvent.click(screen.getByRole("button", { name: "Limpar" }));

    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith(
      "/solicitacoes?visao=lista&setor=abc",
      { scroll: false },
    );
  });

  it("'Ver N' diz o total do servidor: plural, singular e vazio", async () => {
    const view = await openSheet({ seeTotal: 1 });
    expect(
      screen.getByRole("button", { name: "Ver 1 solicitação" }),
    ).toBeInTheDocument();
    view.unmount();

    const zero = await openSheet({ seeTotal: 0 });
    expect(
      screen.getByRole("button", { name: "Nenhuma solicitação" }),
    ).toBeInTheDocument();
    zero.unmount();

    await openSheet({ seeTotal: 17 });
    expect(
      screen.getByRole("button", { name: "Ver 17 solicitações" }),
    ).toBeInTheDocument();
  });

  it("sem `visao` o rodapé traz os dois totais, um por largura (Quadro some no celular; Lista, no desktop)", async () => {
    await openSheet({ seeTotal: { board: 4, list: 5 } });

    const confirm = screen.getByRole("button", { name: /Ver 4 solicitações/ });
    expect(within(confirm).getByText("Ver 4 solicitações")).toHaveClass(
      "max-md:hidden",
    );
    expect(within(confirm).getByText("Ver 5 solicitações")).toHaveClass(
      "md:hidden",
    );
  });

  it("sem `visao` e sem solicitações, os dois rótulos dizem 'Nenhuma solicitação'", async () => {
    await openSheet({ seeTotal: { board: 0, list: 0 } });

    const confirm = screen.getByRole("button", { name: /Nenhuma solicitação/ });
    expect(within(confirm).getAllByText("Nenhuma solicitação")).toHaveLength(2);
  });

  it("'Ver N' fecha o sheet e o foco volta ao gatilho", async () => {
    await openSheet();

    await userEvent.click(
      screen.getByRole("button", { name: "Ver 17 solicitações" }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Abrir filtros" }),
      ).toHaveFocus(),
    );
  });

  it("o Esc fecha o sheet e o foco volta ao gatilho", async () => {
    await openSheet();

    // O foco abre no "Fechar filtros", que tem tooltip: o primeiro Esc fecha o tooltip e o segundo, o sheet.
    await userEvent.keyboard("{Escape}{Escape}");

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Abrir filtros" }),
      ).toHaveFocus(),
    );
  });

  it("a escolha aparece na hora, o 'Ver N' continua o do servidor e o chip volta se a URL não mudou", async () => {
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <>
        <NavigationHolder hold={hold} />
        {tree()}
      </>,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Abrir filtros" }),
    );
    await screen.findByRole("dialog", { name: "Filtros das solicitações" });

    await userEvent.click(radio("Status", "Entregue"));

    expect(checked(radio("Status", "Entregue"))).toBe(true);
    expect(
      screen.getByRole("button", { name: "Ver 17 solicitações" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Limpar" })).not.toHaveAttribute(
      "aria-disabled",
    );

    await act(async () => hold.release());
    await waitFor(() =>
      expect(checked(radio("Status", "Todos os status"))).toBe(true),
    );
  });
});
