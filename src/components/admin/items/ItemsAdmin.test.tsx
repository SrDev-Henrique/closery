import type { PGlite } from "@electric-sql/pglite";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { db } from "@/db";
import { authzOf } from "../../../../test/authz";
import { resetDb } from "../../../../test/db";
import { insertItem, insertSector } from "../../../../test/fixtures";
import { ItemsAdmin } from "./ItemsAdmin";

const NOT_FOUND = new Error("NEXT_HTTP_ERROR_FALLBACK;404");

const mocks = vi.hoisted(
  (): {
    requireAdmin: ReturnType<typeof vi.fn>;
    client: PGlite | undefined;
  } => ({ requireAdmin: vi.fn(), client: undefined }),
);

vi.mock("@/lib/auth/session", () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock("@/db", async () => {
  const { createTestDb } = await import("../../../../test/db");
  const { client, db } = await createTestDb();
  mocks.client = client;
  return { db };
});
vi.mock("@/app/(app)/admin/itens/actions", () => ({
  createItemAction: vi.fn(),
  updateItemAction: vi.fn(),
  setItemActiveAction: vi.fn(),
  moveItemAction: vi.fn(),
}));

async function renderPage(search: Record<string, string> = {}) {
  render(
    <TooltipProvider>
      {await ItemsAdmin({ searchParams: Promise.resolve(search) })}
    </TooltipProvider>,
  );
}

function rowOf(name: string): HTMLElement {
  const row = screen.getByText(name).closest("li");
  if (!row) throw new Error(`linha ${name} ausente`);
  return row;
}

describe("ItemsAdmin", () => {
  beforeEach(async () => {
    if (mocks.client) await resetDb(mocks.client);
    mocks.requireAdmin.mockReset();
    mocks.requireAdmin.mockResolvedValue(authzOf({ role: "admin" }));
  });

  it("operador: requireAdmin lança (notFound) e nada é lido", async () => {
    mocks.requireAdmin.mockRejectedValue(NOT_FOUND);
    await expect(
      ItemsAdmin({ searchParams: Promise.resolve({}) }),
    ).rejects.toBe(NOT_FOUND);
  });

  it("sem setor ativo: título, estado vazio e link para Setores", async () => {
    await insertSector(db, "Parado", { active: false });
    await renderPage();

    expect(
      screen.getByRole("heading", { level: 1, name: "Itens" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2 })).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ir para Setores" }),
    ).toHaveAttribute("href", "/admin/setores");
    // Sem setor não há onde criar item: nem o botão do cabeçalho.
    expect(
      screen.queryByRole("button", { name: "Novo item" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Nome do item")).not.toBeInTheDocument();
  });

  it("setor sem itens: o vazio nomeia o setor e os três botões abrem o modal do setor com os padrões", async () => {
    await insertSector(db, "ULD");
    await renderPage();

    expect(
      screen.getByRole("heading", { level: 2, name: /ULD/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Administração" })).toHaveAttribute(
      "href",
      "/admin",
    );
    // O formulário não fica na página: só no modal.
    expect(screen.queryByLabelText("Nome do item")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("list", { name: /Itens de/ }),
    ).not.toBeInTheDocument();

    // O jsdom não carrega o CSS: o "Novo item" do cabeçalho de desktop e o do celular (um esconde o outro por
    // largura) ficam os dois na árvore, além do botão do vazio. Os três abrem o mesmo modal.
    const triggers = [
      ...screen.getAllByRole("button", { name: "Novo item" }),
      screen.getByRole("button", { name: "Criar o primeiro item" }),
    ];
    expect(triggers).toHaveLength(3);

    for (const trigger of triggers) {
      await userEvent.click(trigger);
      const dialog = await screen.findByRole("dialog", { name: "Novo item" });
      // O título sozinho não diz em que setor o item entra: o nome do setor vem sob ele.
      expect(dialog).toHaveAccessibleDescription("ULD");
      expect(within(dialog).getByLabelText("Nome do item")).toHaveValue("");
      expect(within(dialog).getByLabelText("Unidade")).toHaveValue("unidade");
      expect(
        within(dialog).getByRole("button", { name: "Criar item" }),
      ).toBeInTheDocument();
      await userEvent.keyboard("{Escape}");
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
    }
  });

  it("lista itens com unidade, tipo e selo de inativo", async () => {
    const uld = await insertSector(db, "ULD");
    await insertItem(db, {
      sectorId: uld.id,
      name: "Redes danificadas",
      unit: "unidade",
      kind: "control",
    });
    await insertItem(db, {
      sectorId: uld.id,
      name: "Rolos de fita",
      unit: "rolo",
      kind: "stock",
    });
    await insertItem(db, {
      sectorId: uld.id,
      name: "Antigo",
      unit: "folha grande",
      active: false,
    });
    await renderPage();

    // A posição é a da lista inteira, inativos incluídos.
    expect(
      within(rowOf("Redes danificadas")).getByText("01"),
    ).toBeInTheDocument();
    expect(within(rowOf("Rolos de fita")).getByText("02")).toBeInTheDocument();
    expect(within(rowOf("Antigo")).getByText("03")).toBeInTheDocument();
    expect(
      within(rowOf("Redes danificadas")).getByText("Controle"),
    ).toBeInTheDocument();
    expect(
      within(rowOf("Redes danificadas")).getByText("Unidade"),
    ).toBeInTheDocument();
    expect(
      within(rowOf("Rolos de fita")).getByText("Estoque"),
    ).toBeInTheDocument();
    expect(
      within(rowOf("Rolos de fita")).getByText("Rolo"),
    ).toBeInTheDocument();
    expect(within(rowOf("Antigo")).getByText("Inativo")).toBeInTheDocument();
    expect(
      within(rowOf("Antigo")).getByText("folha grande"),
    ).toBeInTheDocument();
    expect(
      within(rowOf("Antigo")).getByRole("button", { name: "Reativar Antigo" }),
    ).toBeInTheDocument();
    expect(
      within(rowOf("Redes danificadas")).getByRole("button", {
        name: "Subir Redes danificadas",
      }),
    ).toBeDisabled();
  });

  it("filtro ?setor= mostra só o setor pedido e marca o seletor", async () => {
    const almox = await insertSector(db, "Almoxarifado");
    const uld = await insertSector(db, "ULD");
    await insertItem(db, { sectorId: almox.id, name: "Só do almoxarifado" });
    await insertItem(db, { sectorId: uld.id, name: "Só da ULD" });

    await renderPage({ setor: uld.id });

    expect(screen.getByText("Só da ULD")).toBeInTheDocument();
    expect(screen.queryByText("Só do almoxarifado")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "ULD" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen.getByRole("link", { name: "Almoxarifado" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("setor inativo na URL cai no primeiro setor ativo", async () => {
    const almox = await insertSector(db, "Almoxarifado");
    const off = await insertSector(db, "Parado", { active: false });
    await insertItem(db, { sectorId: almox.id, name: "Do almoxarifado" });
    await insertItem(db, { sectorId: off.id, name: "Do parado" });

    await renderPage({ setor: off.id });

    expect(screen.getByText("Do almoxarifado")).toBeInTheDocument();
    expect(screen.queryByText("Do parado")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Parado" }),
    ).not.toBeInTheDocument();
  });

  it("pagina: a segunda página mostra Anterior e 'Página 2 de 2' mantendo o setor", async () => {
    const uld = await insertSector(db, "ULD");
    for (let n = 1; n <= 51; n += 1) {
      await insertItem(db, {
        sectorId: uld.id,
        name: `I${String(n).padStart(2, "0")}`,
      });
    }

    await renderPage({ setor: uld.id, pagina: "2" });

    expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Anterior" })).toHaveAttribute(
      "href",
      `/admin/itens?setor=${uld.id}`,
    );
    expect(screen.getByText("I51")).toBeInTheDocument();
    expect(screen.queryByText("I01")).not.toBeInTheDocument();
    // A posição soma o deslocamento da página: o 51º item é "51", não "01".
    expect(within(rowOf("I51")).getByText("51")).toBeInTheDocument();
  });
});
