import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ShiftCreateDialog } from "./ShiftCreateDialog";

const SECTOR_ID = "6f1d2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b";
const SECTOR_NAME = "Carga";
const DEFAULTS = { name: "Turno 2", startsAt: "14:00", endsAt: "22:00" };

const mocks = vi.hoisted(() => ({
  createShiftAction: vi.fn(),
  updateShiftAction: vi.fn(),
}));

vi.mock("@/app/(app)/admin/turnos/actions", () => ({
  createShiftAction: mocks.createShiftAction,
  updateShiftAction: mocks.updateShiftAction,
}));
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), warning: vi.fn(), error: vi.fn() },
}));

describe("ShiftCreateDialog", () => {
  beforeEach(() => {
    mocks.createShiftAction.mockReset();
  });

  it("o botão do cabeçalho abre o modal 'Novo turno' com os padrões já preenchidos", async () => {
    render(
      <ShiftCreateDialog
        sectorId={SECTOR_ID}
        sectorName={SECTOR_NAME}
        defaults={DEFAULTS}
      />,
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Novo turno" }));

    const dialog = await screen.findByRole("dialog", { name: "Novo turno" });
    expect(dialog).toHaveAccessibleDescription(SECTOR_NAME);
    expect(screen.getByLabelText("Nome do turno")).toHaveValue("Turno 2");
    expect(screen.getByLabelText("Início")).toHaveValue("14:00");
    expect(screen.getByLabelText("Fim")).toHaveValue("22:00");
  });

  it("no vazio o botão tem o próprio rótulo e abre o mesmo modal", async () => {
    render(
      <ShiftCreateDialog
        sectorId={SECTOR_ID}
        sectorName={SECTOR_NAME}
        defaults={DEFAULTS}
        trigger="empty"
      />,
    );

    expect(
      screen.queryByRole("button", { name: "Novo turno" }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Criar o primeiro turno" }),
    );

    expect(
      await screen.findByRole("dialog", { name: "Novo turno" }),
    ).toBeInTheDocument();
  });

  it("criar chama a action com o setor e fecha o modal", async () => {
    mocks.createShiftAction.mockResolvedValue({
      ok: true,
      id: "x",
      warnings: [],
    });
    render(
      <ShiftCreateDialog
        sectorId={SECTOR_ID}
        sectorName={SECTOR_NAME}
        defaults={DEFAULTS}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Novo turno" }));
    await userEvent.click(
      await screen.findByRole("button", { name: "Criar turno" }),
    );

    await waitFor(() =>
      expect(mocks.createShiftAction).toHaveBeenCalledWith({
        sectorId: SECTOR_ID,
        name: "Turno 2",
        startsAt: "14:00",
        endsAt: "22:00",
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("recusa do servidor mostra o erro, mantém o modal aberto e o que foi digitado", async () => {
    mocks.createShiftAction.mockResolvedValue({
      ok: false,
      code: "NAME_TAKEN",
      message: "Já existe um turno com este nome neste setor.",
      fieldErrors: { name: "Já existe um turno com este nome neste setor." },
    });
    render(
      <ShiftCreateDialog
        sectorId={SECTOR_ID}
        sectorName={SECTOR_NAME}
        defaults={DEFAULTS}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Novo turno" }));
    const name = await screen.findByLabelText("Nome do turno");
    await userEvent.clear(name);
    await userEvent.type(name, "Manhã");
    await userEvent.click(screen.getByRole("button", { name: "Criar turno" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Já existe um turno com este nome neste setor.",
    );
    expect(
      screen.getByRole("dialog", { name: "Novo turno" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Nome do turno")).toHaveValue("Manhã");
  });

  it("fechar sem criar descarta o digitado: a próxima abertura volta aos padrões", async () => {
    render(
      <ShiftCreateDialog
        sectorId={SECTOR_ID}
        sectorName={SECTOR_NAME}
        defaults={DEFAULTS}
      />,
    );
    const trigger = screen.getByRole("button", { name: "Novo turno" });

    await userEvent.click(trigger);
    const name = await screen.findByLabelText("Nome do turno");
    await userEvent.clear(name);
    await userEvent.type(name, "Outro nome");
    await userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    await userEvent.click(trigger);

    expect(await screen.findByLabelText("Nome do turno")).toHaveValue(
      "Turno 2",
    );
    expect(mocks.createShiftAction).not.toHaveBeenCalled();
  });
});
