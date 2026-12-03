import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SectorsAdmin } from "@/components/admin/sectors/SectorsAdmin";
import type { SectorRow } from "@/features/admin/sectors";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  listSectors: vi.fn(),
  suggestColorForNewSector: vi.fn(),
  createSectorAction: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock("@/db", () => ({ db: {} }));
vi.mock("@/features/admin/sectors", () => ({
  listSectors: mocks.listSectors,
  suggestColorForNewSector: mocks.suggestColorForNewSector,
}));
// Os componentes de cliente importam as Server Actions; aqui só a tela importa.
vi.mock("@/app/(app)/admin/setores/actions", () => ({
  createSectorAction: mocks.createSectorAction,
  renameSectorAction: vi.fn(),
  setSectorActiveAction: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

function row(overrides: Partial<SectorRow> = {}): SectorRow {
  return {
    id: "s1",
    name: "ULD",
    color: "lilac",
    active: true,
    activePeople: 3,
    pendingInvites: 1,
    ...overrides,
  };
}

function page(
  rows: SectorRow[],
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
const newSectorButtons = () =>
  screen.getAllByRole("button", { name: "Novo setor" });

describe("SectorsAdmin", () => {
  beforeEach(() => {
    mocks.requireAdmin.mockReset();
    mocks.listSectors.mockReset();
    mocks.createSectorAction.mockReset();
    mocks.requireAdmin.mockResolvedValue({ role: "admin" });
    mocks.suggestColorForNewSector.mockReset();
    mocks.suggestColorForNewSector.mockResolvedValue("lilac");
  });

  it("mostra título, link de volta e o botão 'Novo setor' que abre o modal vazio", async () => {
    mocks.listSectors.mockResolvedValue(page([row()]));

    render(await SectorsAdmin({ searchParams: NO_PARAMS }));

    expect(
      screen.getByRole("heading", { level: 1, name: "Setores" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Administração" })).toHaveAttribute(
      "href",
      "/admin",
    );
    // O formulário não fica na página: só no modal.
    expect(screen.queryByLabelText("Nome do setor")).not.toBeInTheDocument();

    await userEvent.click(newSectorButtons()[0] as HTMLElement);

    const dialog = await screen.findByRole("dialog", { name: "Novo setor" });
    expect(within(dialog).getByLabelText("Nome do setor")).toHaveValue("");
    expect(
      within(dialog).getByRole("button", { name: "Criar setor" }),
    ).toBeInTheDocument();
  });

  it("o gatilho do celular (embaixo da descrição) abre o mesmo modal que o do cabeçalho", async () => {
    mocks.listSectors.mockResolvedValue(page([row()]));

    render(await SectorsAdmin({ searchParams: NO_PARAMS }));

    const buttons = newSectorButtons();
    expect(buttons).toHaveLength(2);
    for (const button of buttons) {
      await userEvent.click(button);
      const dialog = await screen.findByRole("dialog", { name: "Novo setor" });
      expect(within(dialog).getByLabelText("Nome do setor")).toHaveValue("");
      await userEvent.keyboard("{Escape}");
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
    }
  });

  it("cada setor ativo é um cartão com o nome, a cor e as contagens, com singular e plural", async () => {
    mocks.listSectors.mockResolvedValue(
      page([
        row({ id: "a", name: "ULD", activePeople: 3, pendingInvites: 1 }),
        row({ id: "b", name: "Pátio", activePeople: 1, pendingInvites: 2 }),
        row({
          id: "c",
          name: "Cargas",
          color: "green",
          activePeople: 0,
          pendingInvites: 0,
        }),
      ]),
    );

    render(await SectorsAdmin({ searchParams: NO_PARAMS }));

    const list = screen.getByRole("list", { name: "Setores ativos" });
    const cards = within(list).getAllByRole("listitem");
    expect(cards).toHaveLength(3);

    expect(
      within(cards[0] as HTMLElement).getByRole("heading", { name: "ULD" }),
    ).toBeInTheDocument();
    expect(within(cards[0] as HTMLElement).getByText("Lilás")).toBeVisible();
    expect(
      within(cards[0] as HTMLElement).getByText("3 pessoas ativas"),
    ).toBeInTheDocument();
    expect(
      within(cards[0] as HTMLElement).getByText("1 convite pendente"),
    ).toBeInTheDocument();

    expect(
      within(cards[1] as HTMLElement).getByText("1 pessoa ativa"),
    ).toBeInTheDocument();
    expect(
      within(cards[1] as HTMLElement).getByText("2 convites pendentes"),
    ).toBeInTheDocument();

    expect(
      within(cards[2] as HTMLElement).getByText("Nenhuma pessoa"),
    ).toBeInTheDocument();
    expect(
      within(cards[2] as HTMLElement).getByText("Nenhum convite pendente"),
    ).toBeInTheDocument();
    expect(within(cards[2] as HTMLElement).getByText("Verde")).toBeVisible();
  });

  it("cada cartão tem 'Editar' e 'Desativar' com o nome do setor no nome acessível", async () => {
    mocks.listSectors.mockResolvedValue(
      page([row({ id: "a", name: "ULD" }), row({ id: "b", name: "Carga" })]),
    );

    render(await SectorsAdmin({ searchParams: NO_PARAMS }));

    expect(
      screen.getByRole("button", { name: "Editar ULD" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Desativar ULD" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Editar Carga" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Desativar Carga" }),
    ).toBeInTheDocument();
  });

  it("'Editar' no cartão abre o modal 'Editar setor' com o nome e a cor do setor", async () => {
    mocks.listSectors.mockResolvedValue(
      page([
        row({ id: "a", name: "ULD" }),
        row({ id: "b", name: "Carga", color: "peach" }),
      ]),
    );

    render(await SectorsAdmin({ searchParams: NO_PARAMS }));
    await userEvent.click(screen.getByRole("button", { name: "Editar Carga" }));

    const dialog = await screen.findByRole("dialog", { name: "Editar setor" });
    expect(within(dialog).getByLabelText("Nome do setor")).toHaveValue("Carga");
    expect(
      within(dialog).getByRole("radio", { name: "Pêssego" }),
    ).toBeChecked();
  });

  it("setor inativo vai para a seção 'Inativos', com o selo, o 'Reativar' e sem 'Desativar'", async () => {
    mocks.listSectors.mockResolvedValue(
      page([
        row({ id: "a", name: "ULD" }),
        row({ id: "b", name: "Antigo", active: false }),
      ]),
    );

    render(await SectorsAdmin({ searchParams: NO_PARAMS }));

    expect(
      screen.getByRole("heading", { level: 2, name: "Inativos" }),
    ).toBeInTheDocument();
    const active = screen.getByRole("list", { name: "Setores ativos" });
    expect(within(active).queryByText("Antigo")).not.toBeInTheDocument();
    const inactive = screen.getByRole("list", { name: "Setores inativos" });
    expect(within(inactive).getByText("Antigo")).toBeInTheDocument();
    expect(within(inactive).getByText("Inativo")).toBeInTheDocument();
    expect(
      within(inactive).getByRole("button", { name: "Reativar Antigo" }),
    ).toBeInTheDocument();
    expect(
      within(inactive).getByRole("button", { name: "Editar Antigo" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Desativar Antigo" }),
    ).not.toBeInTheDocument();
  });

  it("sem setor inativo a seção 'Inativos' não aparece", async () => {
    mocks.listSectors.mockResolvedValue(page([row()]));

    render(await SectorsAdmin({ searchParams: NO_PARAMS }));

    expect(
      screen.queryByRole("heading", { name: "Inativos" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("list", { name: "Setores inativos" }),
    ).not.toBeInTheDocument();
  });

  it("sem setores mostra o vazio, e o botão do vazio abre o mesmo modal", async () => {
    mocks.listSectors.mockResolvedValue(page([]));

    render(await SectorsAdmin({ searchParams: NO_PARAMS }));

    expect(screen.getByRole("heading", { level: 2 })).toBeInTheDocument();
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Criar o primeiro setor" }),
    );

    const dialog = await screen.findByRole("dialog", { name: "Novo setor" });
    expect(within(dialog).getByLabelText("Nome do setor")).toHaveValue("");
  });

  it("só com setores inativos, mostra o vazio e a seção 'Inativos'", async () => {
    mocks.listSectors.mockResolvedValue(
      page([row({ name: "Antigo", active: false })]),
    );

    render(await SectorsAdmin({ searchParams: NO_PARAMS }));

    expect(
      screen.getByRole("button", { name: "Criar o primeiro setor" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reativar Antigo" }),
    ).toBeInTheDocument();
  });

  it("lê ?pagina= e mostra a paginação", async () => {
    mocks.listSectors.mockResolvedValue(
      page([row()], { page: 2, pageCount: 3 }),
    );

    render(
      await SectorsAdmin({ searchParams: Promise.resolve({ pagina: "2" }) }),
    );

    expect(mocks.listSectors).toHaveBeenCalledWith(
      {},
      { page: 2 },
      expect.any(Date),
    );
    expect(screen.getByText("Página 2 de 3")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Anterior" })).toHaveAttribute(
      "href",
      "/admin/setores",
    );
    expect(screen.getByRole("link", { name: "Próxima" })).toHaveAttribute(
      "href",
      "/admin/setores?pagina=3",
    );
  });

  it("numa página depois da primeira só com inativos, não mostra o vazio", async () => {
    mocks.listSectors.mockResolvedValue(
      page([row({ name: "Antigo", active: false })], { page: 2, pageCount: 2 }),
    );

    render(
      await SectorsAdmin({ searchParams: Promise.resolve({ pagina: "2" }) }),
    );

    expect(
      screen.queryByRole("button", { name: "Criar o primeiro setor" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reativar Antigo" }),
    ).toBeInTheDocument();
  });

  it("?pagina= inválida cai na página 1 e uma página só não mostra paginação", async () => {
    mocks.listSectors.mockResolvedValue(page([row()]));

    render(
      await SectorsAdmin({ searchParams: Promise.resolve({ pagina: "abc" }) }),
    );

    expect(mocks.listSectors).toHaveBeenCalledWith(
      {},
      { page: 1 },
      expect.any(Date),
    );
    expect(
      screen.queryByRole("navigation", { name: "Paginação" }),
    ).not.toBeInTheDocument();
  });

  it("operador: requireAdmin lança (notFound), nada é lido nem renderizado", async () => {
    mocks.requireAdmin.mockRejectedValue(
      new Error("NEXT_HTTP_ERROR_FALLBACK;404"),
    );

    await expect(SectorsAdmin({ searchParams: NO_PARAMS })).rejects.toThrow(
      "NEXT_HTTP_ERROR_FALLBACK;404",
    );
    expect(mocks.listSectors).not.toHaveBeenCalled();
  });

  it("o modal 'Novo setor' já vem com a cor sugerida pelo servidor marcada", async () => {
    mocks.listSectors.mockResolvedValue(page([row()]));
    mocks.suggestColorForNewSector.mockResolvedValue("green");

    render(await SectorsAdmin({ searchParams: NO_PARAMS }));
    await userEvent.click(newSectorButtons()[0] as HTMLElement);

    const dialog = await screen.findByRole("dialog", { name: "Novo setor" });
    expect(
      within(dialog).getByRole("radiogroup", { name: "Cor" }),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole("radio", { name: "Verde" })).toBeChecked();
    expect(
      within(dialog).getAllByRole("radio", { checked: true }),
    ).toHaveLength(1);
    expect(mocks.suggestColorForNewSector).toHaveBeenCalledWith({});
  });

  it("sem setores ainda, a sugestão também aparece (primeiro setor: a primeira cor)", async () => {
    mocks.listSectors.mockResolvedValue(page([]));

    render(await SectorsAdmin({ searchParams: NO_PARAMS }));
    await userEvent.click(
      screen.getByRole("button", { name: "Criar o primeiro setor" }),
    );

    const dialog = await screen.findByRole("dialog", { name: "Novo setor" });
    expect(within(dialog).getByRole("radio", { name: "Lilás" })).toBeChecked();
  });

  it("criar pelo modal chama a action com o nome e a cor sugerida e fecha o modal", async () => {
    mocks.listSectors.mockResolvedValue(page([row()]));
    mocks.suggestColorForNewSector.mockResolvedValue("peach");
    mocks.createSectorAction.mockResolvedValue({ ok: true, id: "s2" });

    render(await SectorsAdmin({ searchParams: NO_PARAMS }));
    await userEvent.click(newSectorButtons()[0] as HTMLElement);
    const dialog = await screen.findByRole("dialog", { name: "Novo setor" });
    await userEvent.type(
      within(dialog).getByLabelText("Nome do setor"),
      "Rampa",
    );
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Criar setor" }),
    );

    await waitFor(() =>
      expect(mocks.createSectorAction).toHaveBeenCalledWith({
        name: "Rampa",
        color: "peach",
      }),
    );
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
  });

  it("operador (sem acesso): nenhuma leitura de cor acontece antes do portão", async () => {
    mocks.requireAdmin.mockRejectedValue(new Error("404"));

    await expect(SectorsAdmin({ searchParams: NO_PARAMS })).rejects.toThrow(
      "404",
    );

    expect(mocks.listSectors).not.toHaveBeenCalled();
    expect(mocks.suggestColorForNewSector).not.toHaveBeenCalled();
  });
});
