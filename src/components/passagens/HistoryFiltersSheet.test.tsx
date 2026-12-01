import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { parseHistoryFilters } from "@/features/handovers/historyFilters";
import { HistoryFiltersSheet } from "./HistoryFiltersSheet";

const mocks = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
}));

const SHIFT = "11111111-1111-4111-8111-111111111111";
const ITEM = "22222222-2222-4222-8222-222222222222";
const SHIFTS = [
  { id: SHIFT, name: "Turno Manhã", startsAt: "06:00", endsAt: "14:00" },
];
const ITEMS = [{ id: ITEM, name: "Cinta azul", unit: "unidade", active: true }];
const FILTERS = parseHistoryFilters({}, "2026-11-21");

function renderSheet(
  open = true,
  total = 19,
  onOpenChange = vi.fn(),
  filters = FILTERS,
) {
  return render(
    <TooltipProvider>
      <HistoryFiltersSheet
        open={open}
        onOpenChange={onOpenChange}
        filters={filters}
        shifts={SHIFTS}
        items={ITEMS}
        total={total}
        sectorParam={null}
      />
    </TooltipProvider>,
  );
}

describe("HistoryFiltersSheet", () => {
  beforeEach(() => mocks.replace.mockReset());

  it("abre com título, seções e o total de passagens", () => {
    renderSheet();
    expect(screen.getByText("Filtros")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Fechar filtros" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Ver 19 passagens" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("radio").length).toBeGreaterThan(0);
  });

  it("o fechar tem área de toque de 44px e o círculo de 40px alinhado à borda do desenho", () => {
    renderSheet();
    const close = screen.getByRole("button", { name: "Fechar filtros" });
    expect(close).toHaveClass("size-11", "-my-0.5", "-mr-0.5");
    const circle = close.querySelector("span");
    expect(circle).toHaveClass("size-10", "rounded-full", "bg-accent");
  });

  it("fecha pelo botão", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    renderSheet(true, 19, onOpenChange);
    await user.click(screen.getByRole("button", { name: "Fechar filtros" }));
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

  it("sem filtro ativo, 'Limpar' fica esmaecido; com filtro, volta ao padrão", async () => {
    const { rerender } = renderSheet();
    expect(screen.getByRole("button", { name: "Limpar" })).toHaveClass(
      "opacity-45",
    );
    rerender(
      <TooltipProvider>
        <HistoryFiltersSheet
          open
          onOpenChange={vi.fn()}
          filters={{ ...FILTERS, situation: "missing" }}
          shifts={SHIFTS}
          items={ITEMS}
          total={19}
          sectorParam={null}
        />
      </TooltipProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Limpar" }));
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
    const view = (filters: typeof base) => (
      <TooltipProvider>
        <HistoryFiltersSheet
          open
          onOpenChange={vi.fn()}
          filters={filters}
          shifts={SHIFTS}
          items={ITEMS}
          total={3}
          sectorParam={null}
        />
      </TooltipProvider>
    );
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

  it("com zero passagens o rodapé diz 'Nenhuma passagem'", () => {
    renderSheet(true, 0);
    expect(
      screen.getByRole("button", { name: "Nenhuma passagem" }),
    ).toBeInTheDocument();
  });
});
