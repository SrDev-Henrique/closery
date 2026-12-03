import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ItemCreateDialog } from "./ItemCreateDialog";

const SECTOR_ID = "6f1d2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b";
const SECTOR_NAME = "Carga";

const mocks = vi.hoisted(() => ({
  createItemAction: vi.fn(),
  updateItemAction: vi.fn(),
}));

vi.mock("@/app/(app)/admin/itens/actions", () => ({
  createItemAction: mocks.createItemAction,
  updateItemAction: mocks.updateItemAction,
}));
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

describe("ItemCreateDialog", () => {
  beforeEach(() => {
    mocks.createItemAction.mockReset();
  });

  it("o botão do cabeçalho abre o modal 'Novo item' já com unidade 'Unidade' e tipo Controle", async () => {
    render(<ItemCreateDialog sectorId={SECTOR_ID} sectorName={SECTOR_NAME} />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Novo item" }));

    const dialog = await screen.findByRole("dialog", { name: "Novo item" });
    expect(dialog).toHaveAccessibleDescription(SECTOR_NAME);
    expect(within(dialog).getByLabelText("Nome do item")).toHaveValue("");
    expect(within(dialog).getByLabelText("Unidade")).toHaveValue("unidade");
    expect(
      within(dialog).getByRole("radio", { name: "Controle" }),
    ).toBeChecked();
  });

  it("no vazio o botão tem o próprio rótulo e abre o mesmo modal", async () => {
    render(
      <ItemCreateDialog
        sectorId={SECTOR_ID}
        sectorName={SECTOR_NAME}
        trigger="empty"
      />,
    );

    expect(
      screen.queryByRole("button", { name: "Novo item" }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Criar o primeiro item" }),
    );

    expect(
      await screen.findByRole("dialog", { name: "Novo item" }),
    ).toBeInTheDocument();
  });

  it("criar chama a action com o setor, as escolhas e fecha o modal", async () => {
    mocks.createItemAction.mockResolvedValue({ ok: true, id: "x" });
    render(<ItemCreateDialog sectorId={SECTOR_ID} sectorName={SECTOR_NAME} />);

    await userEvent.click(screen.getByRole("button", { name: "Novo item" }));
    await userEvent.type(
      await screen.findByLabelText("Nome do item"),
      "Rede de proteção",
    );
    await userEvent.click(screen.getByRole("button", { name: "Criar item" }));

    await waitFor(() =>
      expect(mocks.createItemAction).toHaveBeenCalledWith({
        sectorId: SECTOR_ID,
        name: "Rede de proteção",
        unitChoice: "unidade",
        unitOther: "",
        kind: "control",
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("nome vazio: o erro aparece no modal e a action não é chamada", async () => {
    render(<ItemCreateDialog sectorId={SECTOR_ID} sectorName={SECTOR_NAME} />);

    await userEvent.click(screen.getByRole("button", { name: "Novo item" }));
    await userEvent.click(
      await screen.findByRole("button", { name: "Criar item" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Informe o nome.",
    );
    expect(
      screen.getByRole("dialog", { name: "Novo item" }),
    ).toBeInTheDocument();
    expect(mocks.createItemAction).not.toHaveBeenCalled();
  });

  it("recusa do servidor mostra o erro, mantém o modal aberto e o que foi digitado", async () => {
    mocks.createItemAction.mockResolvedValue({
      ok: false,
      code: "NAME_TAKEN",
      message: "Já existe um item com este nome neste setor.",
      fieldErrors: { name: "Já existe um item com este nome neste setor." },
    });
    render(<ItemCreateDialog sectorId={SECTOR_ID} sectorName={SECTOR_NAME} />);

    await userEvent.click(screen.getByRole("button", { name: "Novo item" }));
    await userEvent.type(await screen.findByLabelText("Nome do item"), "Rede");
    await userEvent.click(screen.getByRole("button", { name: "Criar item" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Já existe um item com este nome neste setor.",
    );
    expect(screen.getByLabelText("Nome do item")).toHaveValue("Rede");
  });

  it("fechar sem criar descarta o digitado: a próxima abertura volta aos padrões", async () => {
    render(<ItemCreateDialog sectorId={SECTOR_ID} sectorName={SECTOR_NAME} />);
    const trigger = screen.getByRole("button", { name: "Novo item" });

    await userEvent.click(trigger);
    await userEvent.type(
      await screen.findByLabelText("Nome do item"),
      "Rascunho",
    );
    await userEvent.selectOptions(screen.getByLabelText("Unidade"), "kg");
    await userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    await userEvent.click(trigger);

    expect(await screen.findByLabelText("Nome do item")).toHaveValue("");
    expect(screen.getByLabelText("Unidade")).toHaveValue("unidade");
    expect(mocks.createItemAction).not.toHaveBeenCalled();
  });
});
