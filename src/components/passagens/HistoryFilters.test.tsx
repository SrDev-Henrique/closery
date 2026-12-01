import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  type HistoryFilters as Filters,
  parseHistoryFilters,
} from "@/features/handovers/historyFilters";
import { DATE_DEBOUNCE_MS } from "@/features/handovers/limits";
import {
  createNavigationHold,
  NavigationHolder,
  ScopeFor,
} from "../../../test/historyScope";
import { HistoryFilters } from "./HistoryFilters";

const mocks = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
}));

const SHIFT_A = "11111111-1111-4111-8111-111111111111";
const SHIFT_B = "22222222-2222-4222-8222-222222222222";
const ITEM_A = "44444444-4444-4444-8444-444444444444";
const ITEM_B = "55555555-5555-4555-8555-555555555555";
const SECTOR = "33333333-3333-4333-8333-333333333333";
const SHIFTS = [
  { id: SHIFT_A, name: "Turno Manhã", startsAt: "06:00", endsAt: "14:00" },
  {
    id: SHIFT_B,
    name: "Turno Noite",
    startsAt: "22:00",
    endsAt: "06:00",
    active: false,
  },
];
const ITEMS = [
  { id: ITEM_A, name: "Cinta azul", unit: "unidade", active: true },
];
const DEFAULTS: Filters = parseHistoryFilters({}, "2026-11-21");

const TODAY = "2026-11-21";

// A barra sempre dentro do escopo, como na tela.
function view(
  filters: Filters = DEFAULTS,
  sectorParam: string | null = null,
  shifts: typeof SHIFTS = SHIFTS,
  items: typeof ITEMS = ITEMS,
) {
  return (
    <ScopeFor filters={filters} sectorParam={sectorParam}>
      <HistoryFilters shifts={shifts} items={items} today={TODAY} />
    </ScopeFor>
  );
}

function renderFilters(
  filters: Filters = DEFAULTS,
  sectorParam: string | null = null,
) {
  return render(view(filters, sectorParam));
}

describe("HistoryFilters — aplica na hora", () => {
  beforeEach(() => mocks.replace.mockReset());

  it("começa com os valores da URL e sem botão 'Aplicar filtros'", () => {
    renderFilters();
    expect(
      screen.getByRole("radio", { name: "Últimos 7 dias" }),
    ).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("combobox", { name: "Turno" })).toHaveTextContent(
      "Todos os turnos",
    );
    expect(
      screen.getByRole("combobox", { name: "Situação" }),
    ).toHaveTextContent("Todas");
    expect(screen.queryByText("Aplicar filtros")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Limpar filtros" }),
    ).not.toBeInTheDocument();
  });

  it("trocar o período chama replace com a URL canônica, sem pagina", async () => {
    const user = userEvent.setup();
    renderFilters({ ...DEFAULTS, period: "7" });
    await user.click(screen.getByRole("radio", { name: "Últimos 30 dias" }));
    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith("/passagens?periodo=30");
  });

  it("trocar turno, item e situação preserva o setor do admin", async () => {
    const user = userEvent.setup();
    renderFilters(DEFAULTS, SECTOR);
    await user.click(screen.getByRole("combobox", { name: "Situação" }));
    await user.click(
      await screen.findByRole("option", { name: "Sem passagem" }),
    );
    expect(mocks.replace).toHaveBeenCalledWith(
      "/passagens?situacao=sem-passagem&setor=33333333-3333-4333-8333-333333333333",
    );
  });

  it("turno inativo aparece como '(inativo)' e pode ser escolhido", async () => {
    const user = userEvent.setup();
    renderFilters();
    await user.click(screen.getByRole("combobox", { name: "Turno" }));
    expect(
      await screen.findByRole("option", { name: "Turno Noite (inativo)" }),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("option", { name: "Turno Noite (inativo)" }),
    );
    expect(mocks.replace).toHaveBeenCalledWith(`/passagens?turno=${SHIFT_B}`);
  });

  it("sem setor escolhido, Turno e Item não aparecem", () => {
    render(view(DEFAULTS, "todos", [], []));
    expect(
      screen.queryByRole("combobox", { name: "Turno" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("combobox", { name: "Item" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "Situação" }),
    ).toBeInTheDocument();
  });

  it("intervalo mostra De/Até numa segunda linha e navega só depois da pausa, com as duas datas completas", () => {
    vi.useFakeTimers();
    try {
      renderFilters({
        ...DEFAULTS,
        period: "range",
        from: "2026-11-15",
        to: "2026-11-21",
      });
      expect(screen.getByLabelText("De")).toHaveValue("2026-11-15");
      expect(screen.getByLabelText("Até")).toHaveValue("2026-11-21");

      // Segunda linha: o grupo das datas não contém as pílulas de Turno, Item e Situação.
      const dates = screen.getByRole("group", { name: "Intervalo" });
      expect(
        dates.contains(screen.getByRole("combobox", { name: "Turno" })),
      ).toBe(false);
      expect(
        dates.contains(screen.getByRole("combobox", { name: "Situação" })),
      ).toBe(false);

      fireEvent.change(screen.getByLabelText("De"), {
        target: { value: "0202-11-01" },
      });
      fireEvent.change(screen.getByLabelText("De"), {
        target: { value: "2026-11-01" },
      });
      act(() => {
        vi.advanceTimersByTime(DATE_DEBOUNCE_MS - 1);
      });
      expect(mocks.replace).not.toHaveBeenCalled();
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(mocks.replace).toHaveBeenCalledTimes(1);
      expect(mocks.replace).toHaveBeenCalledWith(
        "/passagens?periodo=intervalo&de=2026-11-01&ate=2026-11-21",
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("fora do Intervalo não há campos de data", () => {
    renderFilters();
    expect(screen.queryByLabelText("De")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("group", { name: "Intervalo" }),
    ).not.toBeInTheDocument();
  });

  it("data parcial ou De depois de Até não navega pela pausa", () => {
    vi.useFakeTimers();
    try {
      renderFilters({
        ...DEFAULTS,
        period: "range",
        from: "2026-11-15",
        to: "2026-11-21",
      });
      fireEvent.change(screen.getByLabelText("De"), { target: { value: "" } });
      act(() => {
        vi.advanceTimersByTime(DATE_DEBOUNCE_MS * 2);
      });
      fireEvent.change(screen.getByLabelText("De"), {
        target: { value: "2026-11-30" },
      });
      act(() => {
        vi.advanceTimersByTime(DATE_DEBOUNCE_MS * 2);
      });
      expect(mocks.replace).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("as datas seguem a URL: 'Limpar filtros' e o intervalo corrigido pelo servidor não deixam o rascunho velho", () => {
    const { rerender } = renderFilters({
      ...DEFAULTS,
      period: "range",
      from: "2026-11-01",
      to: "2026-11-10",
    });
    expect(screen.getByLabelText("De")).toHaveValue("2026-11-01");

    // O servidor corrigiu o intervalo (limite de 93 dias): o campo mostra o corrigido.
    const corrected: Filters = {
      ...DEFAULTS,
      period: "range",
      from: "2026-08-20",
      to: "2026-11-21",
    };
    rerender(view(corrected));
    expect(screen.getByLabelText("De")).toHaveValue("2026-08-20");
    expect(screen.getByLabelText("Até")).toHaveValue("2026-11-21");

    // Voltou ao padrão (Limpar filtros): ao reabrir o Intervalo, as datas são as da URL.
    rerender(view(DEFAULTS));
    rerender(
      view({
        ...DEFAULTS,
        period: "range",
        from: "2026-11-15",
        to: "2026-11-21",
      }),
    );
    expect(screen.getByLabelText("De")).toHaveValue("2026-11-15");
  });

  it("digitar a primeira data não tira o foco do campo, nem quando a URL acompanha", async () => {
    const user = userEvent.setup();
    const base: Filters = {
      ...DEFAULTS,
      period: "range",
      from: "2026-11-15",
      to: "2026-11-21",
    };
    const { rerender } = renderFilters(base);
    const from = screen.getByLabelText("De");
    await user.click(from);
    await user.clear(from);
    await user.type(from, "2026-11-01");
    expect(from).toHaveFocus();

    // A URL volta com a data digitada: o mesmo elemento segue montado e focado.
    rerender(view({ ...base, from: "2026-11-01" }));
    expect(screen.getByLabelText("De")).toBe(from);
    expect(from).toHaveFocus();
    expect(from).toHaveValue("2026-11-01");
  });

  it("'Limpar filtros' é um botão que volta ao padrão com replace, preservando o setor", async () => {
    const user = userEvent.setup();
    renderFilters({ ...DEFAULTS, situation: "missing" }, SECTOR);
    expect(
      screen.queryByRole("link", { name: /Limpar filtros/ }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(`/passagens?setor=${SECTOR}`);
  });

  it("a pílula e o 'Limpar filtros' mostram a escolha antes da resposta do servidor, e a URL vence depois", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <>
        <NavigationHolder hold={hold} />
        {view()}
      </>,
    );
    expect(
      screen.queryByRole("button", { name: "Limpar filtros" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("combobox", { name: "Situação" }));
    await user.click(
      await screen.findByRole("option", { name: "Sem passagem" }),
    );

    expect(
      screen.getByRole("combobox", { name: "Situação" }),
    ).toHaveTextContent("Sem passagem");
    expect(
      screen.getByRole("button", { name: "Limpar filtros" }),
    ).toBeInTheDocument();

    await act(async () => hold.release());
    await waitFor(() =>
      expect(
        screen.getByRole("combobox", { name: "Situação" }),
      ).toHaveTextContent("Todas"),
    );
    expect(
      screen.queryByRole("button", { name: "Limpar filtros" }),
    ).not.toBeInTheDocument();
  });

  it("dois filtros seguidos antes da resposta somam os dois na URL", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <>
        <NavigationHolder hold={hold} />
        {view()}
      </>,
    );

    await user.click(screen.getByRole("combobox", { name: "Situação" }));
    await user.click(
      await screen.findByRole("option", { name: "Sem passagem" }),
    );
    await user.click(screen.getByRole("combobox", { name: "Turno" }));
    await user.click(
      await screen.findByRole("option", { name: "Turno Manhã" }),
    );

    expect(mocks.replace).toHaveBeenLastCalledWith(
      `/passagens?turno=${SHIFT_A}&situacao=sem-passagem`,
    );
    await act(async () => hold.release());
  });

  it("fora de um HistoryScope a barra não monta (o escopo é obrigatório)", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(<HistoryFilters shifts={SHIFTS} items={ITEMS} today={TODAY} />),
    ).toThrow(/HistoryScope/);
    spy.mockRestore();
  });
});

// ---------------------------------------------------------------- Turno, Item e Situação (PA-16)
const MIXED_ITEMS = [
  { id: ITEM_A, name: "Cinta azul", unit: "unidade", active: true },
  { id: ITEM_B, name: "Cinta antiga", unit: "peça", active: false },
];
// Turnos como a lista de hoje os entrega: sem a propriedade `active`.
const PLAIN_SHIFTS = [
  { id: SHIFT_A, name: "Turno Manhã", startsAt: "06:00", endsAt: "14:00" },
  { id: SHIFT_B, name: "Turno Noite", startsAt: "22:00", endsAt: "06:00" },
];

type BarProps = {
  sectorParam?: string | null;
  shifts?: typeof SHIFTS | typeof PLAIN_SHIFTS;
  items?: typeof MIXED_ITEMS;
};

// A barra dentro do escopo otimista, como a tela a monta. `showUrl` devolve a URL como o servidor a
// devolveria depois de um `replace`: o teste troca os filtros e renderiza de novo, em vez de depender
// do valor otimista (que o jsdom desfaz quando a transição acaba sem resposta).
function renderBar(filters: Filters = DEFAULTS, props: BarProps = {}) {
  const sectorParam = props.sectorParam ?? null;
  const bar = (current: Filters) => (
    <ScopeFor filters={current} sectorParam={sectorParam}>
      <HistoryFilters
        shifts={props.shifts ?? SHIFTS}
        items={props.items ?? MIXED_ITEMS}
        today={TODAY}
      />
    </ScopeFor>
  );
  const result = render(bar(filters));
  return {
    ...result,
    showUrl: (next: Filters) => result.rerender(bar(next)),
  };
}

const pillOf = (name: string) => screen.getByRole("combobox", { name });
const optionNames = () =>
  screen.getAllByRole("option").map((option) => option.textContent);

describe("HistoryFilters — Turno, Item e Situação (PA-16)", () => {
  beforeEach(() => mocks.replace.mockReset());

  it("Item vem logo depois de Turno e antes de Situação, em 'Todos os itens' por padrão", () => {
    renderBar();
    const turno = pillOf("Turno");
    const item = pillOf("Item");
    const situacao = pillOf("Situação");
    expect(item).toHaveTextContent("Todos os itens");
    expect(
      turno.compareDocumentPosition(item) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      item.compareDocumentPosition(situacao) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("opções do Item: 'Todos os itens' e '{nome} ({unidade})', com '(inativo)' no desativado", async () => {
    const user = userEvent.setup();
    renderBar();
    await user.click(pillOf("Item"));
    await screen.findAllByRole("option");
    expect(optionNames()).toEqual([
      "Todos os itens",
      "Cinta azul (unidade)",
      "Cinta antiga (peça) (inativo)",
    ]);
  });

  it("opções da Situação: Entregues logo depois de Todas e Esperadas logo depois de Entregues", async () => {
    const user = userEvent.setup();
    renderBar();
    await user.click(pillOf("Situação"));
    await screen.findAllByRole("option");
    expect(optionNames()).toEqual([
      "Todas",
      "Entregues",
      "Esperadas",
      "Aguardando",
      "Confirmada",
      "Não confirmada",
      "Sem passagem",
      "Corrigida",
    ]);
  });

  it("Entregues e Esperadas vão para a URL e voltam do parse", async () => {
    const user = userEvent.setup();
    renderBar();

    await user.click(pillOf("Situação"));
    await user.click(await screen.findByRole("option", { name: "Entregues" }));
    expect(mocks.replace).toHaveBeenLastCalledWith(
      "/passagens?situacao=entregues",
    );
    await user.click(pillOf("Situação"));
    await user.click(await screen.findByRole("option", { name: "Esperadas" }));
    expect(mocks.replace).toHaveBeenLastCalledWith(
      "/passagens?situacao=esperadas",
    );
  });

  it("começa com a situação da URL: entregues e esperadas", () => {
    const { unmount } = renderBar(
      parseHistoryFilters({ situacao: "entregues" }, TODAY),
    );
    expect(pillOf("Situação")).toHaveTextContent("Entregues");
    unmount();

    renderBar(parseHistoryFilters({ situacao: "esperadas" }, TODAY));
    expect(pillOf("Situação")).toHaveTextContent("Esperadas");
  });

  it("item inativo escolhido pela URL aparece selecionado, nunca 'Todos os itens' (C-4)", async () => {
    const user = userEvent.setup();
    renderBar(parseHistoryFilters({ item: ITEM_B }, TODAY));

    expect(pillOf("Item")).toHaveTextContent("Cinta antiga (peça) (inativo)");
    await user.click(pillOf("Item"));
    expect(
      await screen.findByRole("option", {
        name: "Cinta antiga (peça) (inativo)",
        selected: true,
      }),
    ).toBeInTheDocument();
  });

  it("turno inativo escolhido pela URL aparece selecionado como '{nome} (inativo)' (C-4)", async () => {
    const user = userEvent.setup();
    renderBar(parseHistoryFilters({ turno: SHIFT_B }, TODAY));

    expect(pillOf("Turno")).toHaveTextContent("Turno Noite (inativo)");
    await user.click(pillOf("Turno"));
    expect(
      await screen.findByRole("option", {
        name: "Turno Noite (inativo)",
        selected: true,
      }),
    ).toBeInTheDocument();
    expect(optionNames()).toEqual([
      "Todos os turnos",
      "Turno Manhã",
      "Turno Noite (inativo)",
    ]);
  });

  it("turnos sem a propriedade active continuam sem '(inativo)'", async () => {
    const user = userEvent.setup();
    renderBar(DEFAULTS, { shifts: PLAIN_SHIFTS });

    await user.click(pillOf("Turno"));
    await screen.findAllByRole("option");
    expect(optionNames()).toEqual([
      "Todos os turnos",
      "Turno Manhã",
      "Turno Noite",
    ]);
  });

  it("setor sem itens não tem a pílula Item; 'Todos os setores' não tem Turno nem Item", () => {
    const { unmount } = renderBar(DEFAULTS, { items: [] });
    expect(
      screen.queryByRole("combobox", { name: "Item" }),
    ).not.toBeInTheDocument();
    expect(pillOf("Turno")).toBeInTheDocument();
    unmount();

    render(
      <ScopeFor filters={DEFAULTS}>
        <HistoryFilters shifts={[]} items={[]} today={TODAY} />
      </ScopeFor>,
    );
    expect(
      screen.queryByRole("combobox", { name: "Turno" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("combobox", { name: "Item" }),
    ).not.toBeInTheDocument();
    expect(pillOf("Situação")).toBeInTheDocument();
  });

  it("item e turno escolhidos em seguida vão juntos na URL, com o setor, e voltam à página 1", async () => {
    const user = userEvent.setup();
    const bar = renderBar(DEFAULTS, { sectorParam: SECTOR });

    await user.click(pillOf("Turno"));
    await user.click(
      await screen.findByRole("option", { name: "Turno Manhã" }),
    );
    expect(mocks.replace).toHaveBeenLastCalledWith(
      `/passagens?turno=${SHIFT_A}&setor=${SECTOR}`,
    );

    // O servidor devolveu a URL com o turno: a escolha seguinte soma o item.
    bar.showUrl(parseHistoryFilters({ turno: SHIFT_A }, TODAY));
    await user.click(pillOf("Item"));
    await user.click(
      await screen.findByRole("option", { name: "Cinta azul (unidade)" }),
    );
    expect(mocks.replace).toHaveBeenLastCalledWith(
      `/passagens?turno=${SHIFT_A}&item=${ITEM_A}&setor=${SECTOR}`,
    );
    expect(String(mocks.replace.mock.calls.at(-1)?.[0])).not.toContain(
      "pagina=",
    );
  });

  it("voltar o Item para 'Todos os itens' tira o item da URL", async () => {
    const user = userEvent.setup();
    renderBar(parseHistoryFilters({ item: ITEM_A }, TODAY));

    await user.click(pillOf("Item"));
    await user.click(
      await screen.findByRole("option", { name: "Todos os itens" }),
    );

    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith("/passagens");
  });

  it("'Limpar filtros' é um botão com replace: preserva só o setor, e sem filtro ativo ele não existe", async () => {
    const user = userEvent.setup();
    const { unmount } = renderBar(
      { ...DEFAULTS, situation: "missing" },
      { sectorParam: SECTOR },
    );
    expect(
      screen.queryByRole("link", { name: /Limpar filtros/ }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Limpar filtros/ }));
    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith(
      `/passagens?setor=${SECTOR}`,
    );
    unmount();

    renderBar(DEFAULTS);
    expect(
      screen.queryByRole("button", { name: /Limpar filtros/ }),
    ).not.toBeInTheDocument();
  });
});
