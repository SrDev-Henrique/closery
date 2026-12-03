import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SectorCreateDialog } from "@/components/admin/sectors/SectorCreateDialog";

const mocks = vi.hoisted(() => ({
  createSectorAction: vi.fn(),
}));

vi.mock("@/app/(app)/admin/setores/actions", () => ({
  createSectorAction: mocks.createSectorAction,
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

describe("SectorCreateDialog", () => {
  beforeEach(() => {
    mocks.createSectorAction.mockReset();
  });

  it("o botão do cabeçalho abre o modal 'Novo setor' com o campo vazio e a cor sugerida", async () => {
    render(<SectorCreateDialog suggestedColor="pink" />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Novo setor" }));

    await screen.findByRole("dialog", { name: "Novo setor" });
    expect(screen.getByLabelText("Nome do setor")).toHaveValue("");
    expect(screen.getByRole("radio", { name: "Rosa" })).toBeChecked();
  });

  it("no vazio o botão tem o próprio rótulo e abre o mesmo modal", async () => {
    render(<SectorCreateDialog suggestedColor="lilac" trigger="empty" />);

    expect(
      screen.queryByRole("button", { name: "Novo setor" }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Criar o primeiro setor" }),
    );

    expect(
      await screen.findByRole("dialog", { name: "Novo setor" }),
    ).toBeInTheDocument();
  });

  it("criar chama a action e fecha o modal", async () => {
    mocks.createSectorAction.mockResolvedValue({ ok: true, id: "s1" });
    render(<SectorCreateDialog suggestedColor="sky" />);

    await userEvent.click(screen.getByRole("button", { name: "Novo setor" }));
    await userEvent.type(
      await screen.findByLabelText("Nome do setor"),
      "Rampa",
    );
    await userEvent.click(screen.getByRole("button", { name: "Criar setor" }));

    await waitFor(() =>
      expect(mocks.createSectorAction).toHaveBeenCalledWith({
        name: "Rampa",
        color: "sky",
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("nome repetido mostra o erro e mantém o modal aberto com o que foi digitado", async () => {
    mocks.createSectorAction.mockResolvedValue({
      ok: false,
      code: "NAME_TAKEN",
      message: "Já existe um setor com este nome.",
      fieldErrors: { name: "Já existe um setor com este nome." },
    });
    render(<SectorCreateDialog suggestedColor="sky" />);

    await userEvent.click(screen.getByRole("button", { name: "Novo setor" }));
    await userEvent.type(await screen.findByLabelText("Nome do setor"), "ULD");
    await userEvent.click(screen.getByRole("button", { name: "Criar setor" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Já existe um setor com este nome.",
    );
    expect(
      screen.getByRole("dialog", { name: "Novo setor" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Nome do setor")).toHaveValue("ULD");
  });

  it("fechar sem criar descarta o digitado e a cor trocada: a próxima abertura volta à sugestão", async () => {
    render(<SectorCreateDialog suggestedColor="sky" />);
    const trigger = screen.getByRole("button", { name: "Novo setor" });

    await userEvent.click(trigger);
    await userEvent.type(await screen.findByLabelText("Nome do setor"), "ULD");
    await userEvent.click(screen.getByRole("radio", { name: "Verde" }));
    await userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    await userEvent.click(trigger);

    expect(await screen.findByLabelText("Nome do setor")).toHaveValue("");
    expect(screen.getByRole("radio", { name: "Azul" })).toBeChecked();
    expect(mocks.createSectorAction).not.toHaveBeenCalled();
  });
});
