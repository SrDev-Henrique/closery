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
import { parseHistoryFilters } from "@/features/handovers/historyFilters";
import { DATE_DEBOUNCE_MS } from "@/features/handovers/limits";
import {
  createNavigationHold,
  NavigationHolder,
  ScopeFor,
} from "../../../test/historyScope";
import { HistoryFiltersSheet } from "./HistoryFiltersSheet";

const mocks = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
}));

const SHIFT = "11111111-1111-4111-8111-111111111111";
const SHIFT_OFF = "33333333-3333-4333-8333-333333333333";
const ITEM = "22222222-2222-4222-8222-222222222222";
const SHIFTS = [
  { id: SHIFT, name: "Turno Manhã", startsAt: "06:00", endsAt: "14:00" },
];
const ITEMS = [{ id: ITEM, name: "Cinta azul", unit: "unidade", active: true }];
const FILTERS = parseHistoryFilters({}, "2026-11-21");

type SheetProps = React.ComponentProps<typeof HistoryFiltersSheet>;

function sheet(
  filters = FILTERS,
  {
    open = true,
    total = 19,
    onOpenChange = vi.fn(),
    sectorParam = null,
    shifts = SHIFTS,
    items = ITEMS,
  }: {
    open?: boolean;
    total?: number;
    onOpenChange?: () => void;
    sectorParam?: string | null;
    shifts?: SheetProps["shifts"];
    items?: SheetProps["items"];
  } = {},
) {
  return (
    <TooltipProvider>
      <ScopeFor filters={filters} sectorParam={sectorParam}>
        <HistoryFiltersSheet
          open={open}
          onOpenChange={onOpenChange}
          shifts={shifts}
          items={items}
          total={total}
          today="2026-11-21"
        />
      </ScopeFor>
    </TooltipProvider>
  );
}

function renderSheet(
  open = true,
  total = 19,
  onOpenChange = vi.fn(),
  filters = FILTERS,
  shifts: SheetProps["shifts"] = SHIFTS,
  items: SheetProps["items"] = ITEMS,
) {
  return render(sheet(filters, { open, total, onOpenChange, shifts, items }));
}

describe("HistoryFiltersSheet", () => {
  beforeEach(() => mocks.replace.mockReset());

  it("abre com o título, as quatro seções e o total de passagens", () => {
    renderSheet();
    expect(screen.getByText("Filtros")).toBeInTheDocument();
    expect(
      screen.getByRole("dialog", { name: "Filtros do histórico" }),
    ).toBeInTheDocument();
    for (const heading of ["Período", "Turno", "Situação", "Item"]) {
      expect(screen.getAllByText(heading).length).toBeGreaterThan(0);
    }
    expect(
      screen.getByRole("radiogroup", { name: "Situação" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("radiogroup", { name: "Item" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Ver 19 passagens" }),
    ).toBeInTheDocument();
  });

  it("o rótulo de cada seção é mono de 12px com altura de linha 1", () => {
    renderSheet();
    const titles = [...document.querySelectorAll("span.font-mono")].map(
      (node) => node.textContent,
    );
    expect(titles).toEqual(["Período", "Turno", "Situação", "Item"]);
    for (const node of document.querySelectorAll("span.font-mono")) {
      expect(node).toHaveClass("text-[12px]", "leading-none");
    }
  });

  it("'Ver N passagens' fecha a folha", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    renderSheet(true, 19, onOpenChange);
    await user.click(screen.getByRole("button", { name: "Ver 19 passagens" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("escolher uma situação aplica na hora com router.replace", async () => {
    const user = userEvent.setup();
    renderSheet();
    await user.click(screen.getByRole("radio", { name: "Sem passagem" }));
    expect(mocks.replace).toHaveBeenCalledWith(
      "/passagens?situacao=sem-passagem",
    );
  });

  it("turno e item aplicam a escolha; voltar a 'Todos' remove o filtro", async () => {
    const user = userEvent.setup();
    renderSheet();
    await user.click(screen.getByRole("radio", { name: "Turno Manhã" }));
    expect(mocks.replace).toHaveBeenLastCalledWith(`/passagens?turno=${SHIFT}`);
    await user.click(
      screen.getByRole("radio", { name: "Cinta azul (unidade)" }),
    );
    expect(mocks.replace).toHaveBeenLastCalledWith(`/passagens?item=${ITEM}`);
  });

  it("turno e item inativos aparecem com '(inativo)'", () => {
    renderSheet(
      true,
      3,
      vi.fn(),
      FILTERS,
      [
        ...SHIFTS,
        {
          id: SHIFT_OFF,
          name: "Turno Noite",
          startsAt: "22:00",
          endsAt: "06:00",
          active: false,
        },
      ],
      [
        ...ITEMS,
        {
          id: "44444444-4444-4444-8444-444444444444",
          name: "Lona",
          unit: "rolo",
          active: false,
        },
      ],
    );
    expect(
      screen.getByRole("radio", { name: "Turno Noite (inativo)" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("radio", { name: "Lona (rolo) (inativo)" }),
    ).toBeInTheDocument();
  });

  it("sem turnos e sem itens, as seções Turno e Item não aparecem", () => {
    renderSheet(true, 3, vi.fn(), FILTERS, [], []);
    expect(screen.queryByRole("radiogroup", { name: "Turno" })).toBeNull();
    expect(screen.queryByRole("radiogroup", { name: "Item" })).toBeNull();
    expect(
      screen.getByRole("radiogroup", { name: "Situação" }),
    ).toBeInTheDocument();
  });

  it("sem filtro ativo, 'Limpar' é aria-disabled e não navega; com filtro, volta ao padrão", async () => {
    const user = userEvent.setup();
    const { rerender } = renderSheet();
    const clear = screen.getByRole("button", { name: "Limpar" });
    expect(clear).toHaveAttribute("aria-disabled", "true");
    expect(clear).not.toHaveClass("opacity-45");
    await user.click(clear);
    expect(mocks.replace).not.toHaveBeenCalled();

    rerender(sheet({ ...FILTERS, situation: "missing" }));
    const active = screen.getByRole("button", { name: "Limpar" });
    expect(active).not.toHaveAttribute("aria-disabled");
    await user.click(active);
    expect(mocks.replace).toHaveBeenCalledWith("/passagens");
  });

  it("as datas do Intervalo seguem a URL sem remontar o campo", async () => {
    const user = userEvent.setup();
    const base = {
      ...FILTERS,
      period: "range" as const,
      from: "2026-11-15",
      to: "2026-11-21",
    };
    const view = (filters: typeof base) => sheet(filters, { total: 3 });
    const { rerender } = render(view(base));
    const from = screen.getByLabelText("De");
    await user.click(from);
    await user.clear(from);
    await user.type(from, "2026-11-01");
    expect(from).toHaveFocus();

    rerender(view({ ...base, from: "2026-11-01" }));
    expect(screen.getByLabelText("De")).toBe(from);
    expect(from).toHaveFocus();

    // Intervalo corrigido pelo servidor (limite de 93 dias).
    rerender(view({ ...base, from: "2026-08-20" }));
    expect(screen.getByLabelText("De")).toHaveValue("2026-08-20");
  });

  it("no Intervalo as datas são cartões de 16px logo abaixo do Período e navegam depois da pausa", () => {
    vi.useFakeTimers();
    try {
      renderSheet(true, 19, vi.fn(), {
        ...FILTERS,
        period: "range",
        from: "2026-11-15",
        to: "2026-11-21",
      });
      const group = screen.getByRole("group", { name: "Intervalo" });
      expect(group).toHaveClass("grid", "grid-cols-2");
      expect(screen.getByLabelText("De")).toHaveClass("text-base");
      // 10px entre o seletor de período e os cartões de data, como no protótipo.
      expect(group.parentElement).toHaveClass("flex", "flex-col", "gap-2.5");

      fireEvent.change(screen.getByLabelText("De"), {
        target: { value: "2026-11-05" },
      });
      expect(mocks.replace).not.toHaveBeenCalled();
      act(() => {
        vi.advanceTimersByTime(DATE_DEBOUNCE_MS);
      });
      expect(mocks.replace).toHaveBeenCalledWith(
        "/passagens?periodo=intervalo&de=2026-11-05&ate=2026-11-21",
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("fora do Intervalo a folha não mostra datas", () => {
    renderSheet();
    expect(screen.queryByLabelText("De")).not.toBeInTheDocument();
  });

  it("com zero passagens o rodapé diz 'Nenhuma passagem'", () => {
    renderSheet(true, 0);
    expect(
      screen.getByRole("button", { name: "Nenhuma passagem" }),
    ).toBeInTheDocument();
  });

  it("com 1 passagem o rodapé diz 'Ver 1 passagem' (singular)", () => {
    renderSheet(true, 1);
    expect(
      screen.getByRole("button", { name: "Ver 1 passagem" }),
    ).toBeInTheDocument();
  });

  it("o chip marcado muda na hora e o 'Ver N' continua sendo o total do servidor", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <>
        <NavigationHolder hold={hold} />
        {sheet()}
      </>,
    );

    await user.click(screen.getByRole("radio", { name: "Sem passagem" }));

    expect(screen.getByRole("radio", { name: "Sem passagem" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(
      screen.getByRole("button", { name: "Ver 19 passagens" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Limpar" })).not.toHaveClass(
      "opacity-45",
    );

    await act(async () => hold.release());
    await waitFor(() =>
      expect(screen.getByRole("radio", { name: "Todas" })).toHaveAttribute(
        "aria-checked",
        "true",
      ),
    );
  });

  it("'Limpar' com filtro volta ao padrão por replace e preserva o setor", async () => {
    const SECTOR = "33333333-3333-4333-8333-333333333333";
    render(
      sheet({ ...FILTERS, situation: "missing" }, { sectorParam: SECTOR }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Limpar" }));
    expect(mocks.replace).toHaveBeenCalledWith(`/passagens?setor=${SECTOR}`);
  });
});

// ---------------------------------------------------------------- Turno, Situação e Item na folha (PA-16)
const ITEM_OLD = "55555555-5555-4555-8555-555555555555";
const SHIFT_OLD = "44444444-4444-4444-8444-444444444444";
const TODAY = "2026-11-21";
const SHEET_SHIFTS = [
  { id: SHIFT, name: "Turno Manhã", startsAt: "06:00", endsAt: "14:00" },
  {
    id: SHIFT_OLD,
    name: "Turno Antigo",
    startsAt: "10:00",
    endsAt: "12:00",
    active: false,
  },
];
const SHEET_ITEMS = [
  { id: ITEM, name: "Cinta azul", unit: "unidade", active: true },
  { id: ITEM_OLD, name: "Cinta antiga", unit: "peça", active: false },
];

function renderScoped(
  filters = FILTERS,
  props: {
    shifts?: typeof SHEET_SHIFTS;
    items?: typeof SHEET_ITEMS;
    sectorParam?: string | null;
  } = {},
) {
  const view = (current: typeof FILTERS) =>
    sheet(current, {
      shifts: props.shifts ?? SHEET_SHIFTS,
      items: props.items ?? SHEET_ITEMS,
      sectorParam: props.sectorParam ?? null,
    });
  const result = render(view(filters));
  return {
    ...result,
    showUrl: (next: typeof FILTERS) => result.rerender(view(next)),
  };
}

const radiosOf = (group: string) =>
  within(screen.getByRole("radiogroup", { name: group })).getAllByRole("radio");

describe("HistoryFiltersSheet — Turno, Situação e Item (PA-16)", () => {
  beforeEach(() => mocks.replace.mockReset());

  it("Situação: Entregues logo depois de Todas e Esperadas logo depois de Entregues", () => {
    renderScoped();
    expect(radiosOf("Situação").map((radio) => radio.textContent)).toEqual([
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

  it("Entregues e Esperadas vão para a URL e a situação inicial vem dela", async () => {
    const user = userEvent.setup();
    const view = renderScoped();
    await user.click(screen.getByRole("radio", { name: "Entregues" }));
    expect(mocks.replace).toHaveBeenLastCalledWith(
      "/passagens?situacao=entregues",
    );
    await user.click(screen.getByRole("radio", { name: "Esperadas" }));
    expect(mocks.replace).toHaveBeenLastCalledWith(
      "/passagens?situacao=esperadas",
    );

    view.showUrl(parseHistoryFilters({ situacao: "esperadas" }, TODAY));
    expect(screen.getByRole("radio", { name: "Esperadas" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByRole("radio", { name: "Todas" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });

  it("turno e item inativos escolhidos pela URL aparecem marcados com '(inativo)'", () => {
    renderScoped(
      parseHistoryFilters({ turno: SHIFT_OLD, item: ITEM_OLD }, TODAY),
    );
    expect(
      screen.getByRole("radio", { name: "Turno Antigo (inativo)" }),
    ).toHaveAttribute("aria-checked", "true");
    expect(
      screen.getByRole("radio", { name: "Cinta antiga (peça) (inativo)" }),
    ).toHaveAttribute("aria-checked", "true");
    expect(
      screen.getByRole("radio", { name: "Todos os turnos" }),
    ).toHaveAttribute("aria-checked", "false");
    expect(
      screen.getByRole("radio", { name: "Todos os itens" }),
    ).toHaveAttribute("aria-checked", "false");
  });

  it("Item: 'Todos os itens' primeiro e '{nome} ({unidade})' nas demais", () => {
    renderScoped();
    expect(radiosOf("Item").map((radio) => radio.textContent)).toEqual([
      "Todos os itens",
      "Cinta azul (unidade)",
      "Cinta antiga (peça) (inativo)",
    ]);
  });

  it("item e turno escolhidos em seguida vão juntos na URL, com o setor", async () => {
    const user = userEvent.setup();
    const view = renderScoped(FILTERS, { sectorParam: "setor-1" });

    await user.click(screen.getByRole("radio", { name: "Turno Manhã" }));
    expect(mocks.replace).toHaveBeenLastCalledWith(
      `/passagens?turno=${SHIFT}&setor=setor-1`,
    );
    view.showUrl(parseHistoryFilters({ turno: SHIFT }, TODAY));
    await user.click(
      screen.getByRole("radio", { name: "Cinta azul (unidade)" }),
    );
    expect(mocks.replace).toHaveBeenLastCalledWith(
      `/passagens?turno=${SHIFT}&item=${ITEM}&setor=setor-1`,
    );
  });

  it("voltar o Item para 'Todos os itens' tira o item da URL", async () => {
    const user = userEvent.setup();
    renderScoped(parseHistoryFilters({ item: ITEM }, TODAY));
    await user.click(screen.getByRole("radio", { name: "Todos os itens" }));
    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith("/passagens");
  });

  it("sem itens a seção Item não existe; com turnos a seção Turno continua", () => {
    renderScoped(FILTERS, { items: [], shifts: SHEET_SHIFTS });
    expect(
      screen.queryByRole("radiogroup", { name: "Item" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("radiogroup", { name: "Turno" }),
    ).toBeInTheDocument();
  });

  it("'Todos os setores': a folha não tem Turno nem Item", () => {
    renderScoped(FILTERS, { shifts: [], items: [], sectorParam: "todos" });
    expect(
      screen.queryByRole("radiogroup", { name: "Turno" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("radiogroup", { name: "Item" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("radiogroup", { name: "Situação" }),
    ).toBeInTheDocument();
  });

  it("'Limpar' com filtro ativo usa replace e preserva só o setor", async () => {
    const user = userEvent.setup();
    renderScoped(
      { ...FILTERS, situation: "missing" },
      { sectorParam: "setor-1" },
    );
    await user.click(screen.getByRole("button", { name: "Limpar" }));
    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith(
      "/passagens?setor=setor-1",
    );
  });
});
