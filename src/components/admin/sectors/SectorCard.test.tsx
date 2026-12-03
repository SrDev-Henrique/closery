import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SectorCard } from "@/components/admin/sectors/SectorCard";
import type { SectorRow } from "@/features/admin/sectors";

const mocks = vi.hoisted(() => ({
  renameSectorAction: vi.fn(),
  setSectorActiveAction: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/app/(app)/admin/setores/actions", () => ({
  renameSectorAction: mocks.renameSectorAction,
  setSectorActiveAction: mocks.setSectorActiveAction,
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));

const SECTOR: SectorRow = {
  id: "s1",
  name: "Rampa",
  color: "sky",
  active: true,
  activePeople: 2,
  pendingInvites: 1,
};

function renderCard(sector: SectorRow = SECTOR) {
  return render(
    <ul>
      <SectorCard sector={sector} />
    </ul>,
  );
}

describe("SectorCard", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
  });

  it("mostra o nome do setor, o nome da cor e as contagens", () => {
    renderCard();

    expect(screen.getByRole("heading", { name: "Rampa" })).toBeInTheDocument();
    expect(screen.getByText("Azul")).toBeInTheDocument();
    expect(screen.getByText("2 pessoas ativas")).toBeInTheDocument();
    expect(screen.getByText("1 convite pendente")).toBeInTheDocument();
  });

  it("uma pessoa e dois convites: singular e plural certos", () => {
    renderCard({ ...SECTOR, activePeople: 1, pendingInvites: 2 });

    expect(screen.getByText("1 pessoa ativa")).toBeInTheDocument();
    expect(screen.getByText("2 convites pendentes")).toBeInTheDocument();
  });

  it("zero pessoas e zero convites: 'Nenhuma pessoa' e 'Nenhum convite pendente'", () => {
    renderCard({ ...SECTOR, activePeople: 0, pendingInvites: 0 });

    expect(screen.getByText("Nenhuma pessoa")).toBeInTheDocument();
    expect(screen.getByText("Nenhum convite pendente")).toBeInTheDocument();
  });

  it("os botões levam o nome do setor no nome acessível", () => {
    renderCard();

    expect(
      screen.getByRole("button", { name: "Editar Rampa" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Desativar Rampa" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Reativar Rampa" }),
    ).not.toBeInTheDocument();
  });

  it("'Editar' abre o modal com o nome e a cor do setor e salva", async () => {
    mocks.renameSectorAction.mockResolvedValue({ ok: true });
    renderCard();

    await userEvent.click(screen.getByRole("button", { name: "Editar Rampa" }));

    const dialog = await screen.findByRole("dialog", { name: "Editar setor" });
    const field = within(dialog).getByLabelText("Nome do setor");
    expect(field).toHaveValue("Rampa");
    expect(within(dialog).getByRole("radio", { name: "Azul" })).toBeChecked();

    await userEvent.clear(field);
    await userEvent.type(field, "Rampa Norte");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Salvar alterações" }),
    );

    await waitFor(() =>
      expect(mocks.renameSectorAction).toHaveBeenCalledWith({
        id: "s1",
        name: "Rampa Norte",
        color: "sky",
      }),
    );
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
  });

  it("'Desativar' age direto, sem confirmação", async () => {
    mocks.setSectorActiveAction.mockResolvedValue({ ok: true });
    renderCard();

    await userEvent.click(
      screen.getByRole("button", { name: "Desativar Rampa" }),
    );

    await waitFor(() =>
      expect(mocks.setSectorActiveAction).toHaveBeenCalledWith({
        id: "s1",
        active: false,
      }),
    );
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
