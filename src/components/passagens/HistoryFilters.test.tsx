import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  type HistoryFilters as Filters,
  parseHistoryFilters,
} from "@/features/handovers/historyFilters";
import { DATE_DEBOUNCE_MS } from "@/features/handovers/limits";
import { HistoryFilters } from "./HistoryFilters";

const mocks = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
}));

const SHIFT_A = "11111111-1111-4111-8111-111111111111";
const SHIFT_B = "22222222-2222-4222-8222-222222222222";
const ITEM_A = "44444444-4444-4444-8444-444444444444";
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

function renderFilters(
  filters: Filters = DEFAULTS,
  sectorParam: string | null = null,
) {
  return render(
    <HistoryFilters
      filters={filters}
      shifts={SHIFTS}
      items={ITEMS}
      sectorParam={sectorParam}
      today="2026-11-21"
    />,
  );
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
    render(
      <HistoryFilters
        filters={DEFAULTS}
        shifts={[]}
        items={[]}
        sectorParam="todos"
        today="2026-11-21"
      />,
    );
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
    rerender(
      <HistoryFilters
        filters={corrected}
        shifts={SHIFTS}
        items={ITEMS}
        sectorParam={null}
        today="2026-11-21"
      />,
    );
    expect(screen.getByLabelText("De")).toHaveValue("2026-08-20");
    expect(screen.getByLabelText("Até")).toHaveValue("2026-11-21");

    // Voltou ao padrão (Limpar filtros): ao reabrir o Intervalo, as datas são as da URL.
    rerender(
      <HistoryFilters
        filters={DEFAULTS}
        shifts={SHIFTS}
        items={ITEMS}
        sectorParam={null}
        today="2026-11-21"
      />,
    );
    rerender(
      <HistoryFilters
        filters={{
          ...DEFAULTS,
          period: "range",
          from: "2026-11-15",
          to: "2026-11-21",
        }}
        shifts={SHIFTS}
        items={ITEMS}
        sectorParam={null}
        today="2026-11-21"
      />,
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
    rerender(
      <HistoryFilters
        filters={{ ...base, from: "2026-11-01" }}
        shifts={SHIFTS}
        items={ITEMS}
        sectorParam={null}
        today="2026-11-21"
      />,
    );
    expect(screen.getByLabelText("De")).toBe(from);
    expect(from).toHaveFocus();
    expect(from).toHaveValue("2026-11-01");
  });

  it("'Limpar filtros' volta ao padrão preservando o setor", () => {
    renderFilters({ ...DEFAULTS, situation: "missing" }, SECTOR);
    expect(
      screen.getByRole("link", { name: /Limpar filtros/ }),
    ).toHaveAttribute("href", `/passagens?setor=${SECTOR}`);
  });
});
