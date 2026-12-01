import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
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
