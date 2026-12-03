import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import type { ItemRow } from "@/features/admin/items";
import { ItemMoveControls } from "./ItemMoveControls";

const mocks = vi.hoisted(() => ({
  moveItemAction: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/app/(app)/admin/itens/actions", () => ({
  moveItemAction: mocks.moveItemAction,
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));

const ITEM: ItemRow = {
  id: "7a2e3b4c-5d6e-4f70-8b9c-1d2e3f4a5b6c",
  sectorId: "6f1d2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b",
  name: "Rede",
  unit: "rolo",
  kind: "control",
  sortOrder: 2,
  active: true,
  canMoveUp: true,
  canMoveDown: true,
};

function setup(item: Partial<ItemRow> = {}) {
  render(
    <TooltipProvider>
      <ItemMoveControls item={{ ...ITEM, ...item }} />
    </TooltipProvider>,
  );
}

describe("ItemMoveControls", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
    mocks.moveItemAction.mockResolvedValue({ ok: true });
  });

  it("primeiro da lista não sobe", () => {
    setup({ canMoveUp: false });
    expect(screen.getByRole("button", { name: "Subir Rede" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Descer Rede" })).toBeEnabled();
  });

  it("último da lista não desce", () => {
    setup({ canMoveDown: false });
    expect(screen.getByRole("button", { name: "Subir Rede" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Descer Rede" })).toBeDisabled();
  });

  it("o item inativo também sobe e desce", () => {
    setup({ active: false });
    expect(screen.getByRole("button", { name: "Subir Rede" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Descer Rede" })).toBeEnabled();
  });

  it("subir chama a action sem toast de sucesso", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Subir Rede" }));
    await waitFor(() =>
      expect(mocks.moveItemAction).toHaveBeenCalledWith({
        id: ITEM.id,
        direction: "up",
      }),
    );
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
  });

  it("descer chama a action com a direção 'down'", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Descer Rede" }));
    await waitFor(() =>
      expect(mocks.moveItemAction).toHaveBeenCalledWith({
        id: ITEM.id,
        direction: "down",
      }),
    );
  });

  it("erro ao mover aparece em toast", async () => {
    mocks.moveItemAction.mockResolvedValue({
      ok: false,
      code: "NOT_FOUND",
      message: "Item não encontrado. Atualize a página.",
    });
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Descer Rede" }));
    await waitFor(() =>
      expect(mocks.toastError).toHaveBeenCalledWith(
        "Item não encontrado. Atualize a página.",
      ),
    );
  });
});
