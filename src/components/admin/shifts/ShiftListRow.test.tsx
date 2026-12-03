import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import type { ShiftRow } from "@/features/admin/shifts";
import { ShiftListRow } from "./ShiftListRow";

vi.mock("@/app/(app)/admin/turnos/actions", () => ({
  createShiftAction: vi.fn(),
  updateShiftAction: vi.fn(),
  setShiftActiveAction: vi.fn(),
  moveShiftAction: vi.fn(),
}));
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), warning: vi.fn(), error: vi.fn() },
}));

const SHIFT: ShiftRow = {
  id: "7a2e3b4c-5d6e-4f70-8b9c-1d2e3f4a5b6c",
  sectorId: "6f1d2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b",
  name: "Manhã",
  startsAt: "06:00",
  endsAt: "14:30",
  crossesMidnight: false,
  sortOrder: 1,
  active: true,
  canMoveUp: true,
  canMoveDown: true,
  overlaps: [],
};

function renderRow(shift: Partial<ShiftRow> = {}) {
  return render(
    <TooltipProvider>
      <ul>
        <ShiftListRow shift={{ ...SHIFT, ...shift }} />
      </ul>
    </TooltipProvider>,
  );
}

describe("ShiftListRow", () => {
  it("mostra o nome, o horário e a duração", () => {
    renderRow();

    expect(screen.getByText("Manhã")).toBeInTheDocument();
    expect(screen.getByText("06:00–14:30")).toBeInTheDocument();
    expect(screen.getByText("8 h 30 min")).toBeInTheDocument();
  });

  it("o turno ativo tem ↑ ↓, 'Editar' e 'Desativar' com o nome, e nenhum selo", () => {
    renderRow();

    expect(
      screen.getByRole("button", { name: "Subir Manhã" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Descer Manhã" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Editar Manhã" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Desativar Manhã" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Reativar Manhã" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Inativo")).not.toBeInTheDocument();
  });

  it("sem sobreposição e sem travessia não mostra aviso nenhum", () => {
    renderRow();

    expect(
      screen.queryByRole("list", { name: /Avisos/ }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/Sobrepõe/)).not.toBeInTheDocument();
  });

  it("cada sobreposição vira um aviso com o nome e o horário do outro turno", () => {
    renderRow({
      overlaps: [
        { shiftId: "a", name: "Tarde", startsAt: "12:00", endsAt: "20:00" },
        { shiftId: "b", name: "Reforço", startsAt: "13:00", endsAt: "15:00" },
      ],
    });

    const warnings = screen.getByRole("list", { name: "Avisos de Manhã" });
    expect(
      within(warnings).getByText("Sobrepõe o turno Tarde (12:00–20:00)"),
    ).toBeInTheDocument();
    expect(
      within(warnings).getByText("Sobrepõe o turno Reforço (13:00–15:00)"),
    ).toBeInTheDocument();
  });

  it("o turno que passa da meia-noite mostra o aviso", () => {
    renderRow({ startsAt: "22:00", endsAt: "06:00", crossesMidnight: true });

    expect(screen.getByText("22:00–06:00")).toBeInTheDocument();
    expect(screen.getByText("8 h")).toBeInTheDocument();
    expect(
      within(
        screen.getByRole("list", { name: "Avisos de Manhã" }),
      ).getAllByRole("listitem"),
    ).toHaveLength(1);
  });

  it("o inativo tem o selo, 'Editar' e 'Reativar' e nenhum 'Desativar'", () => {
    renderRow({ active: false });

    expect(screen.getByText("Inativo")).toBeInTheDocument();
    expect(screen.getByText("Manhã")).toBeInTheDocument();
    expect(screen.getByText("06:00–14:30")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Editar Manhã" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reativar Manhã" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Desativar Manhã" }),
    ).not.toBeInTheDocument();
  });

  it("'Editar' abre o modal 'Editar turno' com o nome e os horários do turno", async () => {
    renderRow();

    await userEvent.click(screen.getByRole("button", { name: "Editar Manhã" }));

    const dialog = await screen.findByRole("dialog", { name: "Editar turno" });
    expect(within(dialog).getByLabelText("Nome do turno")).toHaveValue("Manhã");
    expect(within(dialog).getByLabelText("Início")).toHaveValue("06:00");
    expect(within(dialog).getByLabelText("Fim")).toHaveValue("14:30");
  });
});
