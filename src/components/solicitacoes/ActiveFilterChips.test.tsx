import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { activeRequestFilters } from "@/features/requests/activeFilters";
import type { RequestFilterChoices } from "@/features/requests/filterOptions";
import { parseRequestFilters } from "@/features/requests/requestFilters";
import { MotionTree } from "../../../test/motion";
import {
  createNavigationHold,
  NavigationHolder,
  RequestsScopeFor,
} from "../../../test/requestsScope";
import { ActiveFilterChips } from "./ActiveFilterChips";
import { useRequestsScope } from "./RequestsScope";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, push: mocks.push }),
}));

const SECTOR = "33333333-3333-4333-8333-333333333333";
const DOCA = "55555555-5555-4555-8555-555555555555";
const ITEM = "66666666-6666-4666-8666-666666666666";
const TODAY = "2026-11-23";

const CHOICES: RequestFilterChoices = {
  destinations: [{ id: DOCA, name: "Doca 3", active: true }],
  creators: [{ id: "ana-teste", name: "Ana Teste" }],
  items: [
    { id: ITEM, name: "Rede de proteção", unit: "unidade", sectorName: "ULD" },
  ],
  allSectors: false,
};

const ALL_ACTIVE = {
  visao: "tabela",
  status: "abertas",
  parada: "1",
  destino: DOCA,
  periodo: "30",
  entrega: "7",
  criador: "ana-teste",
  item: ITEM,
  busca: "rolos",
};

function Probe() {
  const { filters } = useRequestsScope();
  return (
    <div>
      <span data-testid="status">{filters.status}</span>
      <span data-testid="busca">{filters.search}</span>
    </div>
  );
}

function renderChips(
  params: Record<string, string>,
  choices: RequestFilterChoices = CHOICES,
  sector: string | null = SECTOR,
) {
  const hold = createNavigationHold();
  mocks.replace.mockImplementation(() => hold.arm());
  const filters = parseRequestFilters(params, TODAY);
  const view = render(
    <MotionTree>
      <NavigationHolder hold={hold} />
      <RequestsScopeFor filters={filters} sectorParam={sector}>
        <div data-testid="barra">
          <ActiveFilterChips choices={choices} />
        </div>
        <Probe />
      </RequestsScopeFor>
    </MotionTree>,
  );
  return { hold, filters, ...view };
}

const chips = () =>
  within(screen.getByTestId("barra")).queryAllByRole("button");

describe("ActiveFilterChips", () => {
  beforeEach(() => {
    mocks.replace.mockReset();
    mocks.push.mockReset();
  });

  it("sem filtro ativo não desenha nada", () => {
    renderChips({ visao: "lista" });
    expect(screen.getByTestId("barra")).toBeEmptyDOMElement();
  });

  it("a busca sozinha não vira pílula (SO-D2)", () => {
    renderChips({ visao: "lista", busca: "rolos" });
    expect(chips()).toHaveLength(0);
  });

  it("a visão, a página e os limites não viram pílula", () => {
    renderChips({ visao: "tabela", pagina: "2", mais_solicitada: "40" });
    expect(chips()).toHaveLength(0);
  });

  it("uma pílula por filtro ativo, na ordem do puro, cada uma com o aria-label dele", () => {
    const { filters } = renderChips(ALL_ACTIVE);
    const expected = activeRequestFilters(filters, CHOICES);
    expect(expected).toHaveLength(7);
    const buttons = chips();
    expect(buttons).toHaveLength(7);
    expected.forEach((chip, index) => {
      expect(buttons[index]).toHaveAccessibleName(chip.ariaLabel);
      expect(buttons[index]).toHaveAttribute("data-filter", chip.key);
    });
  });

  it("mostra o rótulo em mono maiúsculo e o valor de cada pílula, e o nome acessível é 'Remover filtro {rótulo}: {valor}'", () => {
    renderChips({ visao: "lista", status: "abertas", parada: "1" });
    const status = screen.getByRole("button", {
      name: "Remover filtro Status: Abertas",
    });
    expect(within(status).getByText("Status")).toHaveClass(
      "font-mono",
      "text-[11px]",
      "uppercase",
      "text-muted-foreground",
    );
    expect(within(status).getByText("Abertas")).toHaveClass(
      "font-heading",
      "text-sm",
      "font-bold",
      "truncate",
    );
    expect(
      screen.getByRole("button", {
        name: "Remover filtro Paradas: Só as paradas",
      }),
    ).toBeInTheDocument();
  });

  it("destino inativo, 'Outro', quem criou e item saem pelo rótulo que a pessoa reconhece, nunca pelo id", () => {
    renderChips(
      { visao: "lista", destino: DOCA, criador: "ana-teste", item: ITEM },
      {
        ...CHOICES,
        destinations: [{ id: DOCA, name: "Doca 3", active: false }],
      },
    );
    expect(
      screen.getByRole("button", {
        name: "Remover filtro Destino: Doca 3 (inativo)",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Remover filtro Quem criou: Ana Teste",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Remover filtro Item: Rede de proteção (unidade)",
      }),
    ).toBeInTheDocument();
    for (const button of chips()) {
      expect(button.textContent).not.toContain(DOCA);
      expect(button.textContent).not.toContain(ITEM);
    }
  });

  it("destino 'Outro' vira a pílula 'Outro'", () => {
    renderChips({ visao: "lista", destino: "outro" });
    expect(
      screen.getByRole("button", { name: "Remover filtro Destino: Outro" }),
    ).toBeInTheDocument();
  });

  it("o intervalo de datas aparece como dd/mm/aaaa a dd/mm/aaaa", () => {
    renderChips({
      visao: "lista",
      periodo: "intervalo",
      de: "2026-11-10",
      ate: "2026-11-20",
    });
    expect(
      screen.getByRole("button", {
        name: "Remover filtro Período: 10/11/2026 a 20/11/2026",
      }),
    ).toBeInTheDocument();
  });

  it("cada pílula é um botão de 44px em card, com hover em accent, máximo de 300px, foco por contorno e o X decorativo de 13px", () => {
    renderChips({ visao: "lista", status: "abertas" });
    const chip = screen.getByRole("button", {
      name: "Remover filtro Status: Abertas",
    });
    expect(chip).toHaveAttribute("type", "button");
    expect(chip).toHaveAttribute("data-press", "motion");
    expect(chip).toHaveClass(
      "h-11",
      "max-w-[300px]",
      "rounded-full",
      "bg-card",
      "pl-4",
      "pr-3",
      "gap-2",
      "hover:bg-accent",
      "focus-visible:outline-solid",
    );
    const icon = chip.querySelector("svg");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toHaveClass("size-[13px]");
  });

  it("clicar remove só aquele filtro: a URL perde só ele e mantém os outros, a busca, a visão e o setor, e zera a página", async () => {
    const user = userEvent.setup();
    const { hold } = renderChips({ ...ALL_ACTIVE, pagina: "3" });

    await user.click(
      screen.getByRole("button", {
        name: "Remover filtro Período: Últimos 30 dias",
      }),
    );

    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(
      `/solicitacoes?visao=tabela&destino=${DOCA}&status=abertas&parada=1&entrega=7&item=${ITEM}&criador=ana-teste&busca=rolos&setor=${SECTOR}`,
      { scroll: false },
    );
    expect(mocks.push).not.toHaveBeenCalled();
    await act(async () => hold.release());
  });

  it("a pílula some na hora (o otimista), as outras ficam, e o status e a busca do escopo seguem", async () => {
    const user = userEvent.setup();
    const { hold } = renderChips({
      visao: "lista",
      status: "abertas",
      parada: "1",
      busca: "rolos",
    });
    expect(chips()).toHaveLength(2);

    await user.click(
      screen.getByRole("button", { name: "Remover filtro Status: Abertas" }),
    );

    expect(
      screen.queryByRole("button", { name: "Remover filtro Status: Abertas" }),
    ).toBeNull();
    expect(
      screen.getByRole("button", {
        name: "Remover filtro Paradas: Só as paradas",
      }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("status")).toHaveTextContent("all");
    expect(screen.getByTestId("busca")).toHaveTextContent("rolos");

    // A URL vence: o servidor respondeu sem mudar nada e a pílula volta.
    await act(async () => hold.release());
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Remover filtro Status: Abertas" }),
      ).toBeInTheDocument(),
    );
  });

  it("remover o último filtro tira todas as pílulas e o componente some", async () => {
    const user = userEvent.setup();
    const { hold } = renderChips({ visao: "lista", parada: "1" });
    await user.click(
      screen.getByRole("button", {
        name: "Remover filtro Paradas: Só as paradas",
      }),
    );
    expect(screen.getByTestId("barra")).toBeEmptyDOMElement();
    await act(async () => hold.release());
  });

  it("sem setor na tela (operador) a URL não leva `setor`", async () => {
    const user = userEvent.setup();
    renderChips({ visao: "lista", status: "abertas" }, CHOICES, null);
    await user.click(
      screen.getByRole("button", { name: "Remover filtro Status: Abertas" }),
    );
    expect(mocks.replace).toHaveBeenCalledWith("/solicitacoes?visao=lista", {
      scroll: false,
    });
  });

  it("funciona pelo teclado: Tab chega na pílula e Enter a remove", async () => {
    const user = userEvent.setup();
    renderChips({ visao: "lista", status: "abertas" });
    await user.tab();
    expect(
      screen.getByRole("button", { name: "Remover filtro Status: Abertas" }),
    ).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(mocks.replace).toHaveBeenCalledTimes(1);
  });

  it("valor longo é cortado com reticências dentro dos 300px (o nome acessível guarda o valor inteiro)", () => {
    const longName = "Doca de carga internacional do terminal norte, portão 12";
    renderChips(
      { visao: "lista", destino: DOCA },
      {
        ...CHOICES,
        destinations: [{ id: DOCA, name: longName, active: true }],
      },
    );
    const chip = screen.getByRole("button", {
      name: `Remover filtro Destino: ${longName}`,
    });
    expect(chip).toHaveClass("max-w-[300px]");
    expect(within(chip).getByText(longName)).toHaveClass("min-w-0", "truncate");
  });
});
