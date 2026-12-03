import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import type { ItemRow } from "@/features/admin/items";
import { ItemListRow } from "./ItemListRow";

vi.mock("@/app/(app)/admin/itens/actions", () => ({
  createItemAction: vi.fn(),
  updateItemAction: vi.fn(),
  setItemActiveAction: vi.fn(),
  moveItemAction: vi.fn(),
}));
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const ITEM: ItemRow = {
  id: "7a2e3b4c-5d6e-4f70-8b9c-1d2e3f4a5b6c",
  sectorId: "6f1d2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b",
  name: "Rede de proteção",
  unit: "rolo",
  kind: "control",
  sortOrder: 1,
  active: true,
  canMoveUp: true,
  canMoveDown: true,
};

function renderRow(item: Partial<ItemRow> = {}, position = 1) {
  return render(
    <TooltipProvider>
      <ol>
        <ItemListRow item={{ ...ITEM, ...item }} position={position} />
      </ol>
    </TooltipProvider>,
  );
}

describe("ItemListRow", () => {
  it("mostra a posição, o nome, a unidade e o tipo", () => {
    renderRow();

    expect(screen.getByText("01")).toBeInTheDocument();
    expect(screen.getByText("Rede de proteção")).toBeInTheDocument();
    expect(screen.getByText("Rolo")).toBeInTheDocument();
    expect(screen.getByText("Controle")).toBeInTheDocument();
  });

  it("a posição é a da lista inteira: a segunda página continua de onde a primeira parou", () => {
    renderRow({}, 51);

    expect(screen.getByText("51")).toBeInTheDocument();
    expect(screen.queryByText("01")).not.toBeInTheDocument();
  });

  it("o item de estoque mostra 'Estoque'", () => {
    renderRow({ kind: "stock" });

    expect(screen.getByText("Estoque")).toBeInTheDocument();
    expect(screen.queryByText("Controle")).not.toBeInTheDocument();
  });

  it("a unidade fora da lista aparece como foi gravada", () => {
    renderRow({ unit: "folha grande" });

    expect(screen.getByText("folha grande")).toBeInTheDocument();
  });

  it("o item ativo tem ↑ ↓, 'Editar' e 'Desativar' com o nome, e nenhum selo", () => {
    renderRow();

    for (const name of [
      "Subir Rede de proteção",
      "Descer Rede de proteção",
      "Editar Rede de proteção",
      "Desativar Rede de proteção",
    ]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
    expect(
      screen.queryByRole("button", { name: "Reativar Rede de proteção" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Inativo")).not.toBeInTheDocument();
  });

  it("o primeiro da lista não sobe e o último não desce", () => {
    const { unmount } = renderRow({ canMoveUp: false });
    expect(
      screen.getByRole("button", { name: "Subir Rede de proteção" }),
    ).toBeDisabled();
    unmount();

    renderRow({ canMoveDown: false });
    expect(
      screen.getByRole("button", { name: "Descer Rede de proteção" }),
    ).toBeDisabled();
  });

  it("o inativo tem o selo, 'Editar' e 'Reativar', mantém os ↑ ↓ e não tem 'Desativar'", () => {
    renderRow({ active: false });

    expect(screen.getByText("Inativo")).toBeInTheDocument();
    expect(screen.getByText("Rede de proteção")).toBeInTheDocument();
    expect(screen.getByText("Rolo")).toBeInTheDocument();
    expect(screen.getByText("Controle")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Editar Rede de proteção" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reativar Rede de proteção" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Subir Rede de proteção" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Desativar Rede de proteção" }),
    ).not.toBeInTheDocument();
  });

  it("'Editar' abre o modal 'Editar item' com o nome, a unidade e o tipo do item", async () => {
    renderRow({ kind: "stock" });

    await userEvent.click(
      screen.getByRole("button", { name: "Editar Rede de proteção" }),
    );

    const dialog = await screen.findByRole("dialog", { name: "Editar item" });
    expect(within(dialog).getByLabelText("Nome do item")).toHaveValue(
      "Rede de proteção",
    );
    expect(within(dialog).getByLabelText("Unidade")).toHaveValue("rolo");
    expect(
      within(dialog).getByRole("radio", { name: "Estoque" }),
    ).toBeChecked();
  });
});
