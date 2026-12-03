import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SectorInactiveRow } from "@/components/admin/sectors/SectorInactiveRow";
import type { SectorRow } from "@/features/admin/sectors";

const mocks = vi.hoisted(() => ({
  renameSectorAction: vi.fn(),
  setSectorActiveAction: vi.fn(),
}));

vi.mock("@/app/(app)/admin/setores/actions", () => ({
  renameSectorAction: mocks.renameSectorAction,
  setSectorActiveAction: mocks.setSectorActiveAction,
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const SECTOR: SectorRow = {
  id: "s1",
  name: "Carga",
  color: "peach",
  active: false,
  activePeople: 0,
  pendingInvites: 0,
};

function renderRow() {
  return render(
    <ul>
      <SectorInactiveRow sector={SECTOR} />
    </ul>,
  );
}

describe("SectorInactiveRow", () => {
  beforeEach(() => {
    mocks.renameSectorAction.mockReset();
    mocks.setSectorActiveAction.mockReset();
  });

  it("mostra o nome, o selo 'Inativo' e a nota do que fica guardado", () => {
    renderRow();

    expect(screen.getByText("Carga")).toBeInTheDocument();
    expect(screen.getByText("Inativo")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Turnos e itens dele ficam guardados e voltam ao reativar.",
      ),
    ).toBeInTheDocument();
  });

  it("tem 'Editar' e 'Reativar' com o nome do setor e nenhum 'Desativar'", () => {
    renderRow();

    expect(
      screen.getByRole("button", { name: "Editar Carga" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reativar Carga" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Desativar Carga" }),
    ).not.toBeInTheDocument();
  });

  it("'Reativar' age direto e chama a action", async () => {
    mocks.setSectorActiveAction.mockResolvedValue({ ok: true });
    renderRow();

    await userEvent.click(
      screen.getByRole("button", { name: "Reativar Carga" }),
    );

    await waitFor(() =>
      expect(mocks.setSectorActiveAction).toHaveBeenCalledWith({
        id: "s1",
        active: true,
      }),
    );
  });

  it("'Editar' abre o modal com o nome e a cor do setor", async () => {
    renderRow();

    await userEvent.click(screen.getByRole("button", { name: "Editar Carga" }));

    await screen.findByRole("dialog", { name: "Editar setor" });
    expect(screen.getByLabelText("Nome do setor")).toHaveValue("Carga");
    expect(screen.getByRole("radio", { name: "Pêssego" })).toBeChecked();
  });
});
