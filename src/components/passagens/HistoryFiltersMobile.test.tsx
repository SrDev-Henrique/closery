import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { parseHistoryFilters } from "@/features/handovers/historyFilters";
import {
  createNavigationHold,
  NavigationHolder,
  ScopeFor,
} from "../../../test/historyScope";
import { HistoryFiltersMobile } from "./HistoryFiltersMobile";

const mocks = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
}));

const FILTERS = parseHistoryFilters({}, "2026-11-21");

function mobile(filters = FILTERS) {
  return (
    <TooltipProvider>
      <ScopeFor filters={filters}>
        <HistoryFiltersMobile
          shifts={[]}
          items={[]}
          total={7}
          today="2026-11-21"
        />
      </ScopeFor>
    </TooltipProvider>
  );
}

describe("HistoryFiltersMobile", () => {
  beforeEach(() => mocks.replace.mockReset());

  it("sem filtro o botão não leva contagem e a folha começa fechada", () => {
    render(mobile());
    expect(screen.getByRole("button", { name: "Filtros" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("o botão abre a folha, e o contador do botão segue o valor otimista antes da resposta", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <>
        <NavigationHolder hold={hold} />
        {mobile()}
      </>,
    );

    await user.click(screen.getByRole("button", { name: "Filtros" }));
    await user.click(
      await screen.findByRole("radio", { name: "Sem passagem" }),
    );

    expect(
      screen.getAllByRole("button", {
        name: "Filtros (1 ativo)",
        hidden: true,
      }).length,
    ).toBeGreaterThan(0);

    await act(async () => hold.release());
    await waitFor(() =>
      expect(
        screen.queryByRole("button", {
          name: "Filtros (1 ativo)",
          hidden: true,
        }),
      ).not.toBeInTheDocument(),
    );
  });

  it("com filtros vindos da URL o contador soma cada filtro ativo", () => {
    render(mobile({ ...FILTERS, period: "30", situation: "missing" }));
    expect(
      screen.getByRole("button", { name: "Filtros (2 ativos)" }),
    ).toBeInTheDocument();
  });
});
