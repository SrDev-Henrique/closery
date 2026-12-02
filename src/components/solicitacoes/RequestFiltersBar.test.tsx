import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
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
import {
  RequestFiltersBar,
  RequestFiltersMobileButton,
} from "./RequestFiltersBar";
import { RequestsScope, useRequestsScope } from "./RequestsScope";

const mocks = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
}));

const TODAY = "2026-11-23";
const DOCA = "11111111-1111-4111-8111-111111111111";

const CHOICES: RequestFilterChoices = {
  destinations: [{ id: DOCA, name: "Doca 3", active: true }],
  creators: [
    { id: "ana", name: "Ana Teste" },
    { id: "bruno", name: "Bruno Teste" },
  ],
  items: [],
  allSectors: false,
};

function SheetProbe() {
  const { sheetOpen } = useRequestsScope();
  return (
    <output data-testid="sheet">{sheetOpen ? "aberto" : "fechado"}</output>
  );
}

function tree(
  filters: RequestFilters = defaultRequestFilters(),
  extras: { sector?: string } = {},
) {
  return (
    <TooltipProvider>
      <RequestsScope filters={filters} extras={extras}>
        <SheetProbe />
        <RequestFiltersMobileButton />
        <RequestFiltersBar choices={CHOICES} />
      </RequestsScope>
    </TooltipProvider>
  );
}

const pills = () =>
  screen.queryAllByRole("button", { name: /^Remover filtro/ });

describe("RequestFiltersBar", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.replace.mockReset();
  });

  it("sem filtro: a busca, a pílula 'Filtros' sem contador, nenhuma pílula ativa e nenhum 'Limpar filtros'", () => {
    render(tree());

    expect(screen.getByRole("searchbox")).toHaveValue("");
    expect(screen.getAllByRole("button", { name: "Filtros" })).toHaveLength(2);
    expect(pills()).toHaveLength(0);
    expect(screen.queryByRole("button", { name: "Limpar filtros" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Aplicar filtros" }),
    ).toBeNull();
  });

  it("a pílula 'Filtros' e o botão do celular abrem o mesmo sheet (um estado só)", async () => {
    render(tree());
    const [mobile, desktop] = screen.getAllByRole("button", {
      name: "Filtros",
    });
    if (!mobile || !desktop) throw new Error("faltou um botão de filtros");
    expect(screen.getByTestId("sheet")).toHaveTextContent("fechado");

    await userEvent.click(desktop);
    expect(screen.getByTestId("sheet")).toHaveTextContent("aberto");
  });

  it("o botão do celular abre o sheet e vive num invólucro md:hidden; a pílula do desktop, num grupo max-md:hidden", async () => {
    const { container } = render(tree());
    const mobileBox = container.querySelector(".md\\:hidden");
    expect(mobileBox).toContainElement(
      screen.getAllByRole("button", { name: "Filtros" })[0] as HTMLElement,
    );

    await userEvent.click(
      within(mobileBox as HTMLElement).getByRole("button", { name: "Filtros" }),
    );
    expect(screen.getByTestId("sheet")).toHaveTextContent("aberto");

    const desktopGroup = container.querySelector(".max-md\\:hidden");
    expect(desktopGroup).toContainElement(
      screen.getAllByRole("button", { name: "Filtros" })[1] as HTMLElement,
    );
  });

  it("filtros ativos: o contador de cada botão e uma pílula removível por filtro", () => {
    render(
      tree(
        parseRequestFilters(
          { status: "entregue", parada: "1", periodo: "7" },
          TODAY,
        ),
      ),
    );

    expect(
      screen.getAllByRole("button", { name: "Filtros (3 ativos)" }),
    ).toHaveLength(2);
    expect(pills().map((pill) => pill.getAttribute("aria-label"))).toEqual([
      "Remover filtro Status: Entregue",
      "Remover filtro Paradas: Só as paradas",
      "Remover filtro Período: Últimos 7 dias",
    ]);
    expect(
      screen.getByRole("button", { name: "Limpar filtros" }),
    ).toBeInTheDocument();
  });

  it("a busca não entra no contador (SO-D2), mas faz aparecer 'Limpar filtros'", () => {
    render(tree({ ...defaultRequestFilters(), search: "rede" }));

    expect(screen.getAllByRole("button", { name: "Filtros" })).toHaveLength(2);
    expect(screen.queryByRole("button", { name: /Filtros \(/ })).toBeNull();
    expect(pills()).toHaveLength(0);
    expect(screen.getByRole("searchbox")).toHaveValue("rede");
    expect(
      screen.getByRole("button", { name: "Limpar filtros" }),
    ).toBeInTheDocument();
  });

  it("a pílula remove só o seu filtro, por replace, mantendo visão e setor e voltando à primeira página", async () => {
    render(
      tree(
        {
          ...parseRequestFilters(
            { visao: "lista", status: "entregue", parada: "1" },
            TODAY,
          ),
          page: 3,
        },
        { sector: "abc" },
      ),
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Remover filtro Status: Entregue" }),
    );

    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith(
      "/solicitacoes?visao=lista&parada=1&setor=abc",
      { scroll: false },
    );
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("'Limpar filtros' zera tudo (a busca também), mantém visão e setor e usa replace", async () => {
    render(
      tree(
        parseRequestFilters(
          { visao: "tabela", status: "abertas", busca: "rede" },
          TODAY,
        ),
        {
          sector: "abc",
        },
      ),
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Limpar filtros" }),
    );

    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith(
      "/solicitacoes?visao=tabela&setor=abc",
      { scroll: false },
    );
  });

  it("a pílula some na hora (escopo otimista) e o contador acompanha, antes do servidor responder", async () => {
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <>
        <NavigationHolder hold={hold} />
        {tree(parseRequestFilters({ status: "entregue" }, TODAY))}
      </>,
    );
    expect(
      screen.getAllByRole("button", { name: "Filtros (1 ativo)" }),
    ).toHaveLength(2);

    await userEvent.click(
      screen.getByRole("button", { name: "Remover filtro Status: Entregue" }),
    );

    expect(pills()).toHaveLength(0);
    expect(screen.getAllByRole("button", { name: "Filtros" })).toHaveLength(2);

    await act(async () => hold.release());
    await waitFor(() => expect(pills()).toHaveLength(1));
  });

  it("o destino inativo e o 'Outro' viram pílulas com o rótulo da opção", () => {
    render(
      tree(parseRequestFilters({ destino: "outro", criador: "ana" }, TODAY)),
    );

    expect(pills().map((pill) => pill.getAttribute("aria-label"))).toEqual([
      "Remover filtro Destino: Outro",
      "Remover filtro Quem criou: Ana Teste",
    ]);
  });
});
