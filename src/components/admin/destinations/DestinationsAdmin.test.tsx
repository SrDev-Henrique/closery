import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DestinationsAdmin } from "@/components/admin/destinations/DestinationsAdmin";
import type { DestinationRow } from "@/features/admin/destinations";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  listDestinations: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock("@/db", () => ({ db: {} }));
vi.mock("@/features/admin/destinations", () => ({
  listDestinations: mocks.listDestinations,
}));
vi.mock("@/app/(app)/admin/destinos/actions", () => ({
  createDestinationAction: vi.fn(),
  renameDestinationAction: vi.fn(),
  setDestinationActiveAction: vi.fn(),
}));

function page(
  rows: DestinationRow[],
  extra: Partial<{ page: number; pageCount: number }> = {},
) {
  return {
    rows,
    total: rows.length,
    page: extra.page ?? 1,
    pageCount: extra.pageCount ?? 1,
    pageSize: 50,
  };
}

const NO_PARAMS = Promise.resolve({});

// O jsdom não carrega o CSS: o gatilho do cabeçalho de desktop e o do celular (um esconde o outro por largura)
// ficam os dois na árvore. O `[0]` é o da `action` do `PageHero`.
const newDestinationButtons = () =>
  screen.getAllByRole("button", { name: "Novo destino" });

describe("DestinationsAdmin", () => {
  beforeEach(() => {
    mocks.requireAdmin.mockReset();
    mocks.listDestinations.mockReset();
    mocks.requireAdmin.mockResolvedValue({ role: "admin" });
  });

  it("mostra título, link de volta e o botão 'Novo destino' que abre o modal vazio", async () => {
    mocks.listDestinations.mockResolvedValue(
      page([{ id: "d1", name: "Almoxarifado", active: true }]),
    );

    render(await DestinationsAdmin({ searchParams: NO_PARAMS }));

    expect(
      screen.getByRole("heading", { level: 1, name: "Destinos" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Administração" })).toHaveAttribute(
      "href",
      "/admin",
    );
    expect(screen.getByText("Almoxarifado")).toBeInTheDocument();
    // O formulário não fica na página: só no modal.
    expect(screen.queryByLabelText("Nome do destino")).not.toBeInTheDocument();

    await userEvent.click(newDestinationButtons()[0] as HTMLElement);

    const dialog = await screen.findByRole("dialog", { name: "Novo destino" });
    expect(within(dialog).getByLabelText("Nome do destino")).toHaveValue("");
    expect(
      within(dialog).getByRole("button", { name: "Criar destino" }),
    ).toBeInTheDocument();
  });

  it("o gatilho do celular (embaixo da descrição) abre o mesmo modal que o do cabeçalho", async () => {
    mocks.listDestinations.mockResolvedValue(
      page([{ id: "d1", name: "Almoxarifado", active: true }]),
    );

    render(await DestinationsAdmin({ searchParams: NO_PARAMS }));

    const buttons = newDestinationButtons();
    expect(buttons).toHaveLength(2);
    for (const button of buttons) {
      await userEvent.click(button);
      const dialog = await screen.findByRole("dialog", {
        name: "Novo destino",
      });
      expect(within(dialog).getByLabelText("Nome do destino")).toHaveValue("");
      await userEvent.keyboard("{Escape}");
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
    }
  });

  it("destino ativo tem 'Editar' e 'Desativar' com o nome; o inativo, 'Editar' e 'Reativar'", async () => {
    mocks.listDestinations.mockResolvedValue(
      page([
        { id: "d1", name: "Doca Norte", active: true },
        { id: "d2", name: "Box 7", active: false },
      ]),
    );

    render(await DestinationsAdmin({ searchParams: NO_PARAMS }));

    expect(
      screen.getByRole("button", { name: "Editar Doca Norte" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Desativar Doca Norte" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Reativar Doca Norte" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Editar Box 7" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reativar Box 7" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Desativar Box 7" }),
    ).not.toBeInTheDocument();
  });

  it("destino inativo ganha o selo 'Inativo' e o botão 'Reativar'", async () => {
    mocks.listDestinations.mockResolvedValue(
      page([{ id: "d1", name: "Antigo", active: false }]),
    );

    render(await DestinationsAdmin({ searchParams: NO_PARAMS }));

    expect(screen.getByText("Inativo")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reativar Antigo" }),
    ).toBeInTheDocument();
  });

  it("'Editar' na linha abre o modal 'Editar destino' com o nome da linha", async () => {
    mocks.listDestinations.mockResolvedValue(
      page([
        { id: "d1", name: "Doca Norte", active: true },
        { id: "d2", name: "Doca Sul", active: true },
      ]),
    );

    render(await DestinationsAdmin({ searchParams: NO_PARAMS }));
    await userEvent.click(
      screen.getByRole("button", { name: "Editar Doca Sul" }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: "Editar destino",
    });
    expect(within(dialog).getByLabelText("Nome do destino")).toHaveValue(
      "Doca Sul",
    );
  });

  it("sem destinos mostra o vazio, e o botão do vazio abre o mesmo modal", async () => {
    mocks.listDestinations.mockResolvedValue(page([]));

    render(await DestinationsAdmin({ searchParams: NO_PARAMS }));

    expect(screen.getByRole("heading", { level: 2 })).toBeInTheDocument();
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Criar o primeiro destino" }),
    );

    const dialog = await screen.findByRole("dialog", { name: "Novo destino" });
    expect(within(dialog).getByLabelText("Nome do destino")).toHaveValue("");
  });

  it("lê ?pagina= e mostra a paginação", async () => {
    mocks.listDestinations.mockResolvedValue(
      page([{ id: "d1", name: "Oficina", active: true }], {
        page: 2,
        pageCount: 2,
      }),
    );

    render(
      await DestinationsAdmin({
        searchParams: Promise.resolve({ pagina: "2" }),
      }),
    );

    expect(mocks.listDestinations).toHaveBeenCalledWith({}, { page: 2 });
    expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Anterior" })).toHaveAttribute(
      "href",
      "/admin/destinos",
    );
  });

  it("operador: requireAdmin lança (notFound) e nada é lido", async () => {
    mocks.requireAdmin.mockRejectedValue(
      new Error("NEXT_HTTP_ERROR_FALLBACK;404"),
    );

    await expect(
      DestinationsAdmin({ searchParams: NO_PARAMS }),
    ).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    expect(mocks.listDestinations).not.toHaveBeenCalled();
  });
});
