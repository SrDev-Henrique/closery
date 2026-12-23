import type { PGlite } from "@electric-sql/pglite";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { chooseSectorAction } from "@/app/(app)/actions";
import { db } from "@/db";
import {
  CHOICE_LIST_LIMIT,
  OPERATION_PAGE_SIZE,
} from "@/features/admin/pagination";
import { authzOf } from "../../../test/authz";
import { spDate } from "../../../test/clock";
import { resetDb } from "../../../test/db";
import {
  insertDestination,
  insertItem,
  insertRequest,
  insertRequestItem,
  insertSector,
  insertUser,
} from "../../../test/fixtures";
import { RequestsScreen } from "./RequestsScreen";

const mocks = vi.hoisted(
  (): {
    requireUser: ReturnType<typeof vi.fn>;
    readRememberedSector: ReturnType<typeof vi.fn>;
    client: PGlite | undefined;
  } => ({
    requireUser: vi.fn(),
    readRememberedSector: vi.fn(),
    client: undefined,
  }),
);

vi.mock("@/lib/auth/session", () => ({ requireUser: mocks.requireUser }));
vi.mock("@/features/handovers/sectorCookie", () => ({
  readRememberedSector: mocks.readRememberedSector,
}));
vi.mock("@/db", async () => {
  const { createTestDb } = await import("../../../test/db");
  const { client, db } = await createTestDb();
  mocks.client = client;
  return { db };
});
vi.mock("@/app/(app)/actions", () => ({ chooseSectorAction: vi.fn() }));
vi.mock("@/app/(app)/solicitacoes/actions", () => ({
  createRequestAction: vi.fn(),
  moveRequestAction: vi.fn(),
}));
const nav = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
  replace: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: nav.push,
    refresh: nav.refresh,
    replace: nav.replace,
  }),
  unstable_rethrow: () => {},
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

// 23/11/2026 14:30 em São Paulo. Só o Date é falso: o PGlite continua real.
const NOW = spDate("2026-11-23", "14:30");
const DAY = 86_400_000;
const NIL_ID = "00000000-0000-4000-8000-000000000000";

async function renderScreen(search: Record<string, string> = {}) {
  render(await RequestsScreen({ searchParams: Promise.resolve(search) }));
}

async function seed() {
  const sector = await insertSector(db, "Setor Teste");
  const other = await insertSector(db, "Setor Outro");
  const ana = await insertUser(db, {
    role: "operator",
    sectorId: sector.id,
    name: "Ana Teste",
  });
  const bia = await insertUser(db, {
    role: "operator",
    sectorId: other.id,
    name: "Bia Teste",
  });
  const doca = await insertDestination(db, { name: "Doca 3" });
  return { sector, other, ana, bia, doca };
}

function operator(sectorId: string, userId: string) {
  mocks.requireUser.mockResolvedValue(
    authzOf({ role: "operator", sectorId, userId, name: "Ana Teste" }),
  );
}

function admin() {
  mocks.requireUser.mockResolvedValue(
    authzOf({ role: "admin", userId: "admin-1", name: "Admin Teste" }),
  );
}

const column = (name: string) => screen.getByRole("region", { name });

// O sheet abre pelo botão "Filtros" (há dois no DOM: o do celular e a pílula do desktop; qualquer um serve).
async function openFilters() {
  const [button] = screen.getAllByRole("button", { name: /^Filtros/ });
  if (!button) throw new Error("faltou o botão de filtros");
  await userEvent.click(button);
  return screen.findByRole("dialog", { name: "Filtros das solicitações" });
}

const removePills = () =>
  screen.queryAllByRole("button", { name: /^Remover filtro/ });

describe("RequestsScreen", () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    if (mocks.client) await resetDb(mocks.client);
    mocks.requireUser.mockReset();
    mocks.readRememberedSector.mockReset();
    mocks.readRememberedSector.mockResolvedValue(undefined);
    nav.push.mockReset();
    nav.replace.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("operador: título, subtítulo do quadro, só o próprio setor e sem seletor", async () => {
    const { sector, other, ana, bia, doca } = await seed();
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      destinationId: doca.id,
      description: "Rolos para a doca",
      createdAt: new Date(NOW.getTime() - 2 * DAY),
    });
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Cabo entregue",
      status: "delivered",
      createdAt: new Date(NOW.getTime() - 3 * DAY),
      statusChangedAt: new Date(NOW.getTime() - 1 * DAY),
    });
    await insertRequest(db, {
      sectorId: other.id,
      createdBy: bia.id,
      description: "Do outro setor",
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "quadro", setor: other.id });

    expect(
      screen.getByRole("heading", { level: 1, name: "Solicitações" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "1 solicitada · 0 em separação / trânsito · 1 entregue nos últimos 30 dias",
      ),
    ).toBeInTheDocument();
    expect(
      within(column("Solicitada")).getByRole("link", {
        name: "Rolos para a doca",
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Do outro setor")).toBeNull();
    expect(screen.queryByRole("radiogroup", { name: "Setor" })).toBeNull();
    expect(screen.queryByText("Setor Teste")).toBeNull();
  });

  it("admin em Todos os setores vê o setor na linha e o seletor com Todos", async () => {
    const { sector, other, ana, bia } = await seed();
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Do setor teste",
    });
    await insertRequest(db, {
      sectorId: other.id,
      createdBy: bia.id,
      description: "Do setor outro",
    });
    admin();

    await renderScreen({ visao: "quadro", setor: "todos" });

    const picker = screen.getByRole("radiogroup", { name: "Setor" });
    expect(
      within(picker).getByRole("radio", { name: "Todos os setores" }),
    ).toHaveAttribute("aria-checked", "true");
    const requested = column("Solicitada");
    expect(within(requested).getByText("Do setor teste")).toBeInTheDocument();
    expect(within(requested).getByText("Do setor outro")).toBeInTheDocument();
    expect(within(requested).getByText("Setor Teste")).toBeInTheDocument();
    expect(within(requested).getByText("Setor Outro")).toBeInTheDocument();
  });

  it("admin: o seletor leva o query canônico dos filtros, sem o setor e sem o que é lixo (P45)", async () => {
    const { sector, other } = await seed();
    vi.mocked(chooseSectorAction).mockReset();
    vi.mocked(chooseSectorAction).mockResolvedValue({ ok: true });
    admin();

    await renderScreen({
      setor: sector.id,
      visao: "quadro",
      periodo: "30",
      busca: "rede",
      mais_solicitada: "40",
      foo: "bar",
    });
    await userEvent.click(
      within(screen.getByRole("radiogroup", { name: "Setor" })).getByRole(
        "radio",
        { name: other.name },
      ),
    );

    expect(chooseSectorAction).toHaveBeenCalledTimes(1);
    expect(chooseSectorAction).toHaveBeenCalledWith({
      sectorId: other.id,
      path: "/solicitacoes",
      query: "visao=quadro&periodo=30&busca=rede&mais_solicitada=40",
    });
  });

  it("admin com um setor escolhido vê só ele, sem o nome do setor na linha", async () => {
    const { sector, other, ana, bia } = await seed();
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Do setor teste",
    });
    await insertRequest(db, {
      sectorId: other.id,
      createdBy: bia.id,
      description: "Do setor outro",
    });
    admin();

    await renderScreen({ visao: "quadro", setor: sector.id });

    expect(screen.getByText("Do setor teste")).toBeInTheDocument();
    expect(screen.queryByText("Do setor outro")).toBeNull();
    expect(within(column("Solicitada")).queryByText("Setor Teste")).toBeNull();
  });

  it("operador de setor inativo vê o estado vazio e nada mais", async () => {
    const sector = await insertSector(db, "Setor Parado", { active: false });
    const ana = await insertUser(db, {
      role: "operator",
      sectorId: sector.id,
    });
    operator(sector.id, ana.id);

    await renderScreen();

    expect(screen.getByText("Seu setor está inativo.")).toBeInTheDocument();
    expect(
      screen.getByText("Peça a um administrador para reativá-lo."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Nova solicitação" }),
    ).toBeNull();
  });

  it("admin sem setor ativo vê o caminho para Setores", async () => {
    await insertSector(db, "Setor Parado", { active: false });
    admin();

    await renderScreen();

    expect(screen.getByText("Nenhum setor ativo.")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ir para Setores" }),
    ).toHaveAttribute("href", "/admin/setores");
  });

  it("vazio sem filtro: texto novo, com o convite para criar", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);

    await renderScreen({ visao: "quadro" });

    expect(
      screen.getByText("Nenhuma solicitação para mostrar."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Aparecem aqui as abertas e as entregues ou canceladas nos últimos 30 dias. Use “Nova solicitação” para criar uma.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Nova solicitação" }),
    ).toBeInTheDocument();
  });

  it("vazio na Tabela tem texto próprio", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela" });

    expect(screen.getByText("0 solicitações")).toBeInTheDocument();
    expect(
      screen.getByText("Use “Nova solicitação” para criar uma."),
    ).toBeInTheDocument();
  });

  it("vazio com filtro: texto de filtro e botão para limpar (não link)", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "lista", busca: "nada disso" });

    expect(
      screen.getByText("Nenhuma solicitação com esses filtros."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Mude ou limpe os filtros para ver mais."),
    ).toBeInTheDocument();
    const card = document.querySelector<HTMLElement>(
      '[data-slot="empty-card"]',
    );
    if (!card) throw new Error("o cartão do vazio não está na tela");
    expect(
      within(card).getByRole("button", { name: "Limpar filtros" }),
    ).toHaveAttribute("type", "button");
    expect(screen.queryByRole("link", { name: "Limpar filtros" })).toBeNull();
  });

  it("a busca ignora acento e caixa", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Separação rápida de fita",
    });
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Outra coisa",
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "quadro", busca: "SEPARACAO RAPIDA" });

    expect(screen.getByText("Separação rápida de fita")).toBeInTheDocument();
    expect(screen.queryByText("Outra coisa")).toBeNull();
  });

  it("?criador= e ?destino= desconhecidos são ignorados; ?destino=outro vale", async () => {
    const { sector, ana, doca } = await seed();
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      destinationId: doca.id,
      description: "Para a doca",
    });
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      destinationOther: "Galpão Anexo",
      description: "Para o galpão",
    });
    operator(sector.id, ana.id);

    await renderScreen({
      visao: "lista",
      criador: "desconhecido",
      destino: NIL_ID,
    });
    expect(screen.getByText("Para a doca")).toBeInTheDocument();
    expect(screen.getByText("Para o galpão")).toBeInTheDocument();
    // Valores que o sheet não sabe mostrar viram "todos": nenhuma pílula de filtro ativo.
    expect(removePills()).toHaveLength(0);
  });

  it("?destino=outro filtra só os destinos digitados", async () => {
    const { sector, ana, doca } = await seed();
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      destinationId: doca.id,
      description: "Para a doca",
    });
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      destinationOther: "Galpão Anexo",
      description: "Para o galpão",
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "lista", destino: "outro" });

    expect(screen.queryByText("Para a doca")).toBeNull();
    expect(screen.getByText("Para o galpão")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remover filtro Destino: Outro" }),
    ).toBeInTheDocument();
  });

  it("?destino= de um destino inativo além do teto de escolhas continua aplicado (P56)", async () => {
    const { sector, ana, doca } = await seed();
    for (let index = 0; index < CHOICE_LIST_LIMIT; index += 1) {
      await insertDestination(db, {
        name: `Destino ${String(index).padStart(3, "0")}`,
      });
    }
    // Inativo ordena depois dos 201 ativos: fica fora das 200 opções.
    const antigo = await insertDestination(db, {
      name: "Zona Antiga",
      active: false,
    });
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      destinationId: antigo.id,
      description: "Pede a zona antiga",
    });
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      destinationId: doca.id,
      description: "Pede a doca",
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "lista", destino: antigo.id });

    expect(screen.getByText("Pede a zona antiga")).toBeInTheDocument();
    expect(screen.queryByText("Pede a doca")).toBeNull();
  }, 60_000);

  it("sem visao renderiza o Quadro e a Lista, dois seletores com o aria-current certo e nenhum id repetido", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    operator(sector.id, ana.id);

    await renderScreen();

    const navs = screen.getAllByRole("navigation", { name: "Visão" });
    expect(navs).toHaveLength(2);
    const [listNav, boardNav] = navs;
    if (!listNav || !boardNav) throw new Error("faltou um seletor de visão");
    // A classe de largura mora no invólucro (o seletor e a nota), não no <nav>.
    const listBox = listNav.closest<HTMLElement>(
      '[data-slot="request-view-switcher"]',
    );
    const boardBox = boardNav.closest<HTMLElement>(
      '[data-slot="request-view-switcher"]',
    );
    if (!listBox || !boardBox) throw new Error("faltou o invólucro do seletor");
    expect(listBox).toHaveClass("md:hidden");
    expect(
      within(listNav).getByRole("link", { name: "Lista" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      within(listNav).getByRole("link", { name: "Quadro" }),
    ).not.toHaveAttribute("aria-current");
    expect(boardBox).toHaveClass("hidden", "md:flex");
    expect(
      within(boardNav).getByRole("link", { name: "Quadro" }),
    ).toHaveAttribute("aria-current", "page");
    // Cada largura leva a nota da própria visão.
    expect(
      within(boardBox).getByText(
        "Arraste um cartão para outra coluna para mudar o status",
      ),
    ).toBeInTheDocument();
    expect(
      within(listBox).getByText("Abertas + encerradas nos últimos 30 dias"),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("region", { name: "Solicitada" })).toHaveLength(
      2,
    );

    const ids = Array.from(document.querySelectorAll("[id]")).map(
      (element) => element.id,
    );
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("'Nova solicitação' é um botão só e mora na ação do PageHero, na linha do título", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);

    await renderScreen({ visao: "quadro" });

    expect(
      screen.getAllByRole("button", { name: "Nova solicitação" }),
    ).toHaveLength(1);
    const action = document.querySelector<HTMLElement>(
      '[data-slot="page-hero-action"]',
    );
    if (!action) throw new Error("faltou a ação do PageHero");
    expect(
      within(action).getByRole("button", { name: "Nova solicitação" }),
    ).toBeInTheDocument();
    expect(
      document.querySelector('[data-slot="page-hero-heading-row"]'),
    ).toContainElement(screen.getByRole("heading", { level: 1 }));
  });

  it("admin vê o seletor de setor no layout `fit`; o operador não vê seletor nenhum", async () => {
    const { sector, ana } = await seed();
    admin();
    await renderScreen({ visao: "quadro", setor: "todos" });

    expect(screen.getByRole("radiogroup", { name: "Setor" })).toHaveAttribute(
      "data-layout",
      "fit",
    );
    cleanup();

    operator(sector.id, ana.id);
    await renderScreen({ visao: "quadro" });

    expect(screen.queryByRole("radiogroup", { name: "Setor" })).toBeNull();
  });

  it.each([
    [
      "Quadro",
      { visao: "quadro" },
      "Arraste um cartão para outra coluna para mudar o status",
    ],
    ["Lista", { visao: "lista" }, "Abertas + encerradas nos últimos 30 dias"],
    [
      "Tabela",
      { visao: "tabela" },
      "Todas as datas, da mais recente à mais antiga",
    ],
  ])("a nota do %s aparece à direita do seletor de visão", async (_name, params, note) => {
    const { sector, ana } = await seed();
    await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    operator(sector.id, ana.id);

    await renderScreen(params);

    expect(screen.getByText(note)).toBeInTheDocument();
  });

  it("o Quadro vazio mantém a nota do arrasto (como o protótipo)", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);

    await renderScreen({ visao: "quadro" });

    expect(
      screen.getByText("Nenhuma solicitação para mostrar."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Arraste um cartão para outra coluna para mudar o status",
      ),
    ).toBeInTheDocument();
  });

  it("a Lista com período escolhido não tem a nota da janela de 30 dias", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "lista", periodo: "30" });

    expect(screen.queryByText(/Abertas \+ encerradas/)).toBeNull();
  });

  it("o Quadro que virou Lista (Status = Cancelada) não tem a nota do arrasto", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "quadro", status: "cancelada" });

    expect(screen.queryByText(/Arraste um cartão/)).toBeNull();
  });

  it.each([
    [0, "0 canceladas nos últimos 30 dias"],
    [1, "1 cancelada nos últimos 30 dias"],
    [2, "2 canceladas nos últimos 30 dias"],
  ])("Status = Cancelada fora da Tabela: o subtítulo conta as canceladas (%i) e diz a janela", async (count, subtitle) => {
    const { sector, ana } = await seed();
    for (let index = 0; index < count; index += 1) {
      await insertRequest(db, {
        sectorId: sector.id,
        createdBy: ana.id,
        description: `Desistida ${index}`,
        status: "cancelled",
        createdAt: new Date(NOW.getTime() - 3 * DAY),
        statusChangedAt: new Date(NOW.getTime() - DAY),
      });
    }
    operator(sector.id, ana.id);

    await renderScreen({ visao: "quadro", status: "cancelada" });

    expect(screen.getByText(subtitle)).toBeInTheDocument();
    expect(screen.queryByText(/solicitadas? ·/)).toBeNull();
  });

  it("Status = Cancelada com período escolhido: o subtítulo sai sem a janela de 30 dias", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      status: "cancelled",
      createdAt: new Date(NOW.getTime() - 3 * DAY),
      statusChangedAt: new Date(NOW.getTime() - DAY),
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "lista", status: "cancelada", periodo: "30" });

    expect(screen.getByText("1 cancelada")).toBeInTheDocument();
    expect(screen.queryByText(/nos últimos 30 dias/)).toBeNull();
  });

  it("Status = Cancelada na Tabela continua com o subtítulo da Tabela", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      status: "cancelled",
      createdAt: new Date(NOW.getTime() - 3 * DAY),
      statusChangedAt: new Date(NOW.getTime() - DAY),
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela", status: "cancelada" });

    expect(screen.getByText("1 solicitação")).toBeInTheDocument();
    expect(screen.queryByText(/^\d+ canceladas?/)).toBeNull();
  });

  it("com visao=lista só a Lista, com os quatro grupos", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "lista" });

    expect(screen.getAllByRole("navigation", { name: "Visão" })).toHaveLength(
      1,
    );
    expect(screen.getByRole("link", { name: "Lista" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen.getByRole("region", { name: "Cancelada" }),
    ).toBeInTheDocument();
  });

  it("a Tabela mostra o subtítulo, as colunas e a contagem de itens e de dias", async () => {
    const { sector, ana } = await seed();
    const stock = await insertItem(db, {
      sectorId: sector.id,
      kind: "stock",
      name: "Fita",
    });
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Fita para a doca",
      createdAt: new Date(NOW.getTime() - 5 * DAY),
    });
    await insertRequestItem(db, {
      requestId: created.id,
      itemId: stock.id,
      quantity: 12,
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela" });

    expect(screen.getByText("1 solicitação")).toBeInTheDocument();
    const row = screen.getByRole("row", { name: /Fita para a doca/ });
    const cells = within(row).getAllByRole("cell");
    expect(cells[2]).toHaveTextContent("1");
    expect(cells[3]).toHaveTextContent("Ana Teste");
    expect(cells[3]?.querySelector("img")).toHaveAttribute(
      "src",
      `/api/avatar/v2/${ana.id}`,
    );
    expect(cells[4]).toHaveTextContent("18/11/2026");
    expect(cells[6]).toHaveTextContent("5");
    expect(within(row).getByText("Parada há 5 dias")).toBeInTheDocument();
  });

  it("a Tabela não aplica a janela de 30 dias e pagina de 20 em 20, numerada", async () => {
    const { sector, ana } = await seed();
    for (let index = 0; index < 45; index += 1) {
      await insertRequest(db, {
        sectorId: sector.id,
        createdBy: ana.id,
        description: `Antiga ${String(index).padStart(2, "0")}`,
        status: "delivered",
        createdAt: new Date(NOW.getTime() - (60 + index) * DAY),
        statusChangedAt: new Date(NOW.getTime() - (50 + index) * DAY),
      });
    }
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela" });

    expect(screen.getByText("45 solicitações")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(OPERATION_PAGE_SIZE + 1);
    expect(screen.getByText("Mostrando 1–20 de 45")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Próxima" })).toHaveAttribute(
      "href",
      "/solicitacoes?visao=tabela&pagina=2",
    );
    expect(screen.getByRole("link", { name: "Página 3" })).toHaveAttribute(
      "href",
      "/solicitacoes?visao=tabela&pagina=3",
    );
  });

  it.each([
    ["3", "última página"],
    ["99", "página além do fim (cai na última)"],
  ])("a Tabela na página %s (%s) mostra as 5 últimas, com o intervalo fechando no total", async (pagina) => {
    const { sector, ana } = await seed();
    for (let index = 0; index < 45; index += 1) {
      await insertRequest(db, {
        sectorId: sector.id,
        createdBy: ana.id,
        description: `Antiga ${String(index).padStart(2, "0")}`,
        status: "delivered",
        createdAt: new Date(NOW.getTime() - (60 + index) * DAY),
        statusChangedAt: new Date(NOW.getTime() - (50 + index) * DAY),
      });
    }
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela", pagina });

    expect(screen.getAllByRole("row")).toHaveLength(6);
    expect(screen.getByText("Mostrando 41–45 de 45")).toBeInTheDocument();
    expect(screen.getByText("Antiga 44")).toBeInTheDocument();
    expect(screen.queryByText("Antiga 00")).toBeNull();
    expect(screen.queryByRole("link", { name: "Próxima" })).toBeNull();
  });

  it("no Quadro Entregue só traz os últimos 30 dias, e com período a nota some", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Entregue há 29 dias",
      status: "delivered",
      createdAt: new Date(NOW.getTime() - 40 * DAY),
      statusChangedAt: new Date(NOW.getTime() - 29 * DAY),
    });
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Entregue há 31 dias",
      status: "delivered",
      createdAt: new Date(NOW.getTime() - 40 * DAY),
      statusChangedAt: new Date(NOW.getTime() - 31 * DAY),
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "quadro" });

    expect(screen.getByText("Entregue há 29 dias")).toBeInTheDocument();
    expect(screen.queryByText("Entregue há 31 dias")).toBeNull();
    expect(
      within(column("Entregue")).getByText("Últimos 30 dias"),
    ).toBeInTheDocument();
  });

  it("a coluna cheia mostra Carregar mais com o total do servidor", async () => {
    const { sector, ana } = await seed();
    for (let index = 0; index < 25; index += 1) {
      await insertRequest(db, {
        sectorId: sector.id,
        createdBy: ana.id,
        description: `Pedido ${String(index).padStart(2, "0")}`,
        createdAt: new Date(NOW.getTime() - (index + 1) * 60_000),
      });
    }
    operator(sector.id, ana.id);

    await renderScreen({ visao: "quadro" });

    const requested = column("Solicitada");
    expect(within(requested).getByText("25")).toBeInTheDocument();
    expect(within(requested).getAllByRole("article")).toHaveLength(20);
    expect(within(requested).getByText("20 de 25")).toBeInTheDocument();
    expect(
      within(requested).getByRole("button", { name: "Carregar mais" }),
    ).toBeInTheDocument();
  });

  it("Nova solicitação: operador não escolhe setor; admin em Todos escolhe", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);
    await renderScreen({ visao: "quadro" });
    await userEvent.click(
      screen.getByRole("button", { name: "Nova solicitação" }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Nova solicitação",
    });
    expect(within(dialog).queryByLabelText("Setor")).toBeNull();
    expect(within(dialog).getByLabelText("Destino")).toBeInTheDocument();
    expect(within(dialog).getByText("Setor Teste")).toBeInTheDocument();
  });

  it("Nova solicitação do admin com setor escolhido mostra a linha do setor, sem o campo", async () => {
    const { other } = await seed();
    admin();
    await renderScreen({ visao: "quadro", setor: other.id });

    await userEvent.click(
      screen.getByRole("button", { name: "Nova solicitação" }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: "Nova solicitação",
    });
    expect(within(dialog).queryByLabelText("Setor")).toBeNull();
    expect(within(dialog).getByText("Setor Outro")).toBeInTheDocument();
  });

  it("Nova solicitação do admin em Todos os setores tem o campo Setor", async () => {
    await seed();
    admin();
    await renderScreen({ visao: "quadro", setor: "todos" });

    await userEvent.click(
      screen.getByRole("button", { name: "Nova solicitação" }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: "Nova solicitação",
    });
    expect(within(dialog).getByLabelText("Setor")).toBeInTheDocument();
    // Cada setor aparece uma vez só, no chip: não há linha do setor no título.
    expect(within(dialog).getAllByText("Setor Teste")).toHaveLength(1);
    expect(within(dialog).getAllByText("Setor Outro")).toHaveLength(1);
  });
});

describe("RequestsScreen: busca, pílulas e sheet de filtros", () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    if (mocks.client) await resetDb(mocks.client);
    mocks.requireUser.mockReset();
    mocks.readRememberedSector.mockReset();
    mocks.readRememberedSector.mockResolvedValue(undefined);
    nav.push.mockReset();
    nav.replace.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("a barra tem a busca e a pílula 'Filtros'; sem 'Aplicar filtros' e sem o formulário antigo", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);

    await renderScreen({ visao: "lista", busca: "rede" });

    expect(screen.getByRole("searchbox")).toHaveValue("rede");
    expect(
      screen.queryByRole("button", { name: "Aplicar filtros" }),
    ).toBeNull();
    expect(
      screen.queryByRole("form", { name: "Filtros das solicitações" }),
    ).toBeNull();
    expect(screen.queryByLabelText("Período")).toBeNull();
  });

  it("sem filtro e sem busca: nenhuma pílula e nenhum 'Limpar filtros' na barra", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);

    await renderScreen({ visao: "lista" });

    expect(removePills()).toHaveLength(0);
    expect(screen.queryByRole("button", { name: "Limpar filtros" })).toBeNull();
  });

  it("a busca não conta no botão, mas 'Limpar filtros' aparece (e é um botão do escopo)", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);

    await renderScreen({ visao: "lista", busca: "rede" });

    expect(screen.getAllByRole("button", { name: "Filtros" })).toHaveLength(2);
    // A tela está vazia (nenhuma solicitação com a busca): o vazio também tem o seu "Limpar filtros".
    // A barra vem antes no DOM; é o botão dela que este caso prova.
    const [barClear] = screen.getAllByRole("button", {
      name: "Limpar filtros",
    });
    expect(barClear.closest('[data-slot="empty-card"]')).toBeNull();
    await userEvent.click(barClear);
    expect(nav.replace).toHaveBeenCalledExactlyOnceWith(
      "/solicitacoes?visao=lista",
      { scroll: false },
    );
  });

  it("filtros ativos viram pílulas e o contador; remover uma mantém visão e setor do admin", async () => {
    const { sector } = await seed();
    admin();

    await renderScreen({
      visao: "lista",
      setor: sector.id,
      status: "entregue",
      parada: "1",
      periodo: "7",
    });

    expect(
      screen.getAllByRole("button", { name: "Filtros (3 ativos)" }),
    ).toHaveLength(2);
    expect(
      removePills().map((pill) => pill.getAttribute("aria-label")),
    ).toEqual([
      "Remover filtro Status: Entregue",
      "Remover filtro Paradas: Só as paradas",
      "Remover filtro Período: Últimos 7 dias",
    ]);

    await userEvent.click(
      screen.getByRole("button", { name: "Remover filtro Status: Entregue" }),
    );

    expect(nav.replace).toHaveBeenCalledExactlyOnceWith(
      `/solicitacoes?visao=lista&periodo=7&parada=1&setor=${sector.id}`,
      { scroll: false },
    );
  });

  it("o destino inativo escolhido pela URL vira pílula com '(inativo)' (P56)", async () => {
    const { sector, ana } = await seed();
    const velho = await insertDestination(db, {
      name: "Galpão Velho",
      active: false,
    });
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      destinationId: velho.id,
      description: "Para o galpão velho",
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela", destino: velho.id });

    expect(screen.getByText("Para o galpão velho")).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Remover filtro Destino: Galpão Velho (inativo)",
      }),
    ).toBeInTheDocument();
  });

  it("o sheet abre pelo botão com os valores da URL marcados", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);

    await renderScreen({
      visao: "tabela",
      status: "entregue",
      parada: "1",
      periodo: "7",
    });
    const dialog = await openFilters();

    const status = within(dialog).getByRole("radiogroup", { name: "Status" });
    expect(
      within(status).getByRole("radio", { name: "Entregue" }),
    ).toHaveAttribute("aria-checked", "true");
    expect(
      within(dialog).getByRole("switch", { name: "Só as paradas" }),
    ).toHaveAttribute("aria-checked", "true");
    const period = within(dialog).getByRole("radiogroup", { name: "Período" });
    expect(
      within(period).getByRole("radio", { name: "Últimos 7 dias" }),
    ).toHaveAttribute("aria-checked", "true");
  });

  it("escolher no sheet aplica na hora, pela URL (replace, visão mantida), sem 'Aplicar filtros'", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);
    await renderScreen({ visao: "quadro" });
    const dialog = await openFilters();

    await userEvent.click(
      within(
        within(dialog).getByRole("radiogroup", { name: "Status" }),
      ).getByRole("radio", {
        name: "Abertas",
      }),
    );

    expect(nav.replace).toHaveBeenCalledExactlyOnceWith(
      "/solicitacoes?visao=quadro&status=abertas",
      { scroll: false },
    );
    expect(nav.push).not.toHaveBeenCalled();
  });

  async function seedForTotals() {
    const { sector, ana } = await seed();
    const recent = {
      sectorId: sector.id,
      createdBy: ana.id,
      createdAt: new Date(NOW.getTime() - 3 * DAY),
      statusChangedAt: new Date(NOW.getTime() - DAY),
      events: false,
    };
    await insertRequest(db, { ...recent, description: "Solicitada 1" });
    await insertRequest(db, { ...recent, description: "Solicitada 2" });
    await insertRequest(db, {
      ...recent,
      description: "Em trânsito",
      status: "in_transit",
    });
    await insertRequest(db, {
      ...recent,
      description: "Entregue",
      status: "delivered",
    });
    await insertRequest(db, {
      ...recent,
      description: "Cancelada",
      status: "cancelled",
    });
    operator(sector.id, ana.id);
  }

  it.each([
    ["a Tabela soma os cinco", { visao: "tabela" }, "Ver 5 solicitações"],
    ["a Lista soma os quatro grupos", { visao: "lista" }, "Ver 5 solicitações"],
    [
      "o Quadro soma só as três colunas",
      { visao: "quadro" },
      "Ver 4 solicitações",
    ],
  ])("'Ver N': %s (totais do servidor)", async (_name, params, label) => {
    await seedForTotals();

    await renderScreen(params);
    const dialog = await openFilters();

    expect(
      within(dialog).getByRole("button", { name: label }),
    ).toBeInTheDocument();
  });

  it("'Ver N' sem `visao`: o rodapé traz os dois totais, um por largura (SE-E23)", async () => {
    await seedForTotals();

    await renderScreen();
    const dialog = await openFilters();

    expect(within(dialog).getByText("Ver 4 solicitações")).toHaveClass(
      "max-md:hidden",
    );
    expect(within(dialog).getByText("Ver 5 solicitações")).toHaveClass(
      "md:hidden",
    );
  });

  it("'Ver N' vazio: 'Nenhuma solicitação' no rodapé", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela" });
    const dialog = await openFilters();

    expect(
      within(dialog).getByRole("button", { name: "Nenhuma solicitação" }),
    ).toBeInTheDocument();
  });

  it("admin em 'Todos os setores': o item de mesmo nome em dois setores ganha o setor; num setor só, não", async () => {
    const { sector, other, ana, bia } = await seed();
    const fitaUld = await insertItem(db, {
      sectorId: sector.id,
      name: "Fita",
      unit: "rolo",
      kind: "stock",
    });
    const fitaOutro = await insertItem(db, {
      sectorId: other.id,
      name: "Fita",
      unit: "rolo",
      kind: "stock",
    });
    const first = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Pede fita daqui",
    });
    await insertRequestItem(db, { requestId: first.id, itemId: fitaUld.id });
    const second = await insertRequest(db, {
      sectorId: other.id,
      createdBy: bia.id,
      description: "Pede fita de lá",
    });
    await insertRequestItem(db, { requestId: second.id, itemId: fitaOutro.id });
    admin();

    await renderScreen({ visao: "tabela", setor: "todos" });
    let dialog = await openFilters();
    let items = within(
      within(dialog).getByRole("radiogroup", { name: "Item" }),
    ).getAllByRole("radio");
    expect(items.map((radio) => radio.textContent).sort()).toEqual(
      [
        "Fita (rolo) · Setor Outro",
        "Fita (rolo) · Setor Teste",
        "Todos os itens",
      ].sort(),
    );
    cleanup();

    await renderScreen({ visao: "tabela", setor: sector.id });
    dialog = await openFilters();
    items = within(
      within(dialog).getByRole("radiogroup", { name: "Item" }),
    ).getAllByRole("radio");
    expect(items.map((radio) => radio.textContent)).toEqual([
      "Todos os itens",
      "Fita (rolo)",
    ]);
  });

  it("operador: o sheet não oferece item de outro setor", async () => {
    const { sector, other, ana, bia } = await seed();
    const mine = await insertItem(db, {
      sectorId: sector.id,
      name: "Item do setor",
      kind: "stock",
    });
    const theirs = await insertItem(db, {
      sectorId: other.id,
      name: "Item do outro",
      kind: "stock",
    });
    const own = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
    });
    await insertRequestItem(db, { requestId: own.id, itemId: mine.id });
    const foreign = await insertRequest(db, {
      sectorId: other.id,
      createdBy: bia.id,
    });
    await insertRequestItem(db, { requestId: foreign.id, itemId: theirs.id });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela" });
    const dialog = await openFilters();

    const labels = within(
      within(dialog).getByRole("radiogroup", { name: "Item" }),
    )
      .getAllByRole("radio")
      .map((radio) => radio.textContent);
    expect(labels).toEqual(["Todos os itens", "Item do setor (unidade)"]);
  });
});

// Os filtros que os números do dashboard abrem: status, parada, entrega e item.
describe("RequestsScreen: filtros novos", () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    if (mocks.client) await resetDb(mocks.client);
    mocks.requireUser.mockReset();
    mocks.readRememberedSector.mockReset();
    mocks.readRememberedSector.mockResolvedValue(undefined);
    nav.push.mockReset();
    nav.replace.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("?status= filtra e o seletor mostra o status aplicado", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Ainda solicitada",
    });
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Já entregue",
      status: "delivered",
      createdAt: new Date(NOW.getTime() - 3 * DAY),
      statusChangedAt: new Date(NOW.getTime() - DAY),
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela", status: "entregue" });

    expect(screen.getByText("Já entregue")).toBeInTheDocument();
    expect(screen.queryByText("Ainda solicitada")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Remover filtro Status: Entregue" }),
    ).toBeInTheDocument();
    expect(screen.getByText("1 solicitação")).toBeInTheDocument();
  });

  it("?status=nao-canceladas e ?status=abertas valem; lixo vira todos", async () => {
    const { sector, ana } = await seed();
    for (const [description, status] of [
      ["Pedido aberto", "requested"],
      ["Pedido entregue", "delivered"],
      ["Pedido cancelado", "cancelled"],
    ] as const) {
      await insertRequest(db, {
        sectorId: sector.id,
        createdBy: ana.id,
        description,
        status,
        createdAt: new Date(NOW.getTime() - 3 * DAY),
        statusChangedAt:
          status === "requested"
            ? new Date(NOW.getTime() - 3 * DAY)
            : new Date(NOW.getTime() - DAY),
      });
    }
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela", status: "nao-canceladas" });
    expect(screen.getByText("Pedido aberto")).toBeInTheDocument();
    expect(screen.getByText("Pedido entregue")).toBeInTheDocument();
    expect(screen.queryByText("Pedido cancelado")).toBeNull();
    expect(
      screen.getByRole("button", {
        name: "Remover filtro Status: Não canceladas",
      }),
    ).toBeInTheDocument();
  });

  it("Quadro com status=cancelada mostra a Lista, onde as canceladas aparecem", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Pedido desistido",
      status: "cancelled",
      createdAt: new Date(NOW.getTime() - 3 * DAY),
      statusChangedAt: new Date(NOW.getTime() - DAY),
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "quadro", status: "cancelada" });

    expect(screen.getByText("Pedido desistido")).toBeInTheDocument();
  });

  it.each([
    ["visao=quadro", { visao: "quadro", status: "cancelada" }],
    ["sem visao", { status: "cancelada" }],
  ])("status=cancelada (%s): o seletor marca a Lista, que é a visão mostrada", async (_name, params) => {
    const { sector, ana } = await seed();
    await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    operator(sector.id, ana.id);

    await renderScreen(params);

    const navs = screen.getAllByRole("navigation", { name: "Visão" });
    expect(navs).toHaveLength(1);
    const nav = within(navs[0] as HTMLElement);
    expect(nav.getByRole("link", { name: "Lista" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(nav.getByRole("link", { name: "Quadro" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("?status= desconhecido cai em Todos os status", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Qualquer",
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela", status: "<script>" });

    expect(screen.getByText("Qualquer")).toBeInTheDocument();
    expect(removePills()).toHaveLength(0);
  });

  it("?parada=1 mostra só as paradas há mais de 72 h", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Pedido antigo",
      createdAt: new Date(NOW.getTime() - 4 * DAY),
    });
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Pedido de 72 h exatas",
      createdAt: new Date(NOW.getTime() - 3 * DAY),
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela", parada: "1" });

    expect(screen.getByText("Pedido antigo")).toBeInTheDocument();
    expect(screen.queryByText("Pedido de 72 h exatas")).toBeNull();
    expect(
      screen.getByRole("button", {
        name: "Remover filtro Paradas: Só as paradas",
      }),
    ).toBeInTheDocument();
  });

  it("?entrega= no Quadro: a janela de 30 dias some e a nota não aparece", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Entregue há 40 dias",
      status: "delivered",
      createdAt: new Date(NOW.getTime() - 45 * DAY),
      statusChangedAt: new Date(NOW.getTime() - 40 * DAY),
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "quadro" });
    expect(screen.queryByText("Entregue há 40 dias")).toBeNull();
    cleanup();

    await renderScreen({
      visao: "quadro",
      entrega: "intervalo",
      entrega_de: "2026-10-01",
      entrega_ate: "2026-11-23",
    });

    expect(screen.getByText("Entregue há 40 dias")).toBeInTheDocument();
    expect(
      within(column("Entregue")).queryByText("Últimos 30 dias"),
    ).toBeNull();
    expect(
      screen.getByText(
        "0 solicitadas · 0 em separação / trânsito · 1 entregue",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Remover filtro Entregue em: 01/10/2026 a 23/11/2026",
      }),
    ).toBeInTheDocument();
    const dialog = await openFilters();
    expect(within(dialog).getByLabelText("Entregue de")).toHaveValue(
      "2026-10-01",
    );
    expect(within(dialog).getByLabelText("Entregue até")).toHaveValue(
      "2026-11-23",
    );
  });

  it("Entregue em nunca abre em branco: Intervalo começa na última semana", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);
    await renderScreen({ visao: "tabela" });

    const dialog = await openFilters();
    await userEvent.click(
      within(
        within(dialog).getByRole("radiogroup", { name: "Entregue em" }),
      ).getByRole("radio", { name: "Intervalo" }),
    );

    // Nunca em branco: o Intervalo aplica na hora a última semana (a URL é a fonte; o replace é do escopo).
    expect(nav.replace).toHaveBeenCalledExactlyOnceWith(
      "/solicitacoes?visao=tabela&entrega=intervalo&entrega_de=2026-11-17&entrega_ate=2026-11-23",
      { scroll: false },
    );
  });

  it("?item= conhecido filtra; desconhecido ou de outro setor é ignorado", async () => {
    const { sector, other, ana, bia } = await seed();
    const rede = await insertItem(db, {
      sectorId: sector.id,
      name: "Rede de proteção",
      unit: "rede",
      kind: "stock",
    });
    const alheio = await insertItem(db, {
      sectorId: other.id,
      name: "Item alheio",
      unit: "peça",
      kind: "stock",
    });
    const withRede = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Pede rede",
    });
    await insertRequestItem(db, { requestId: withRede.id, itemId: rede.id });
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Sem item",
    });
    const foreign = await insertRequest(db, {
      sectorId: other.id,
      createdBy: bia.id,
      description: "Pede item alheio",
    });
    await insertRequestItem(db, { requestId: foreign.id, itemId: alheio.id });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela", item: rede.id });
    expect(screen.getByText("Pede rede")).toBeInTheDocument();
    expect(screen.queryByText("Sem item")).toBeNull();
    const dialog = await openFilters();
    const itemRadios = within(
      within(dialog).getByRole("radiogroup", { name: "Item" }),
    ).getAllByRole("radio");
    expect(itemRadios.map((radio) => radio.textContent)).toEqual([
      "Todos os itens",
      "Rede de proteção (rede)",
    ]);
    expect(itemRadios[1]).toHaveAttribute("aria-checked", "true");
    cleanup();

    await renderScreen({ visao: "tabela", item: alheio.id });
    expect(screen.getByText("Pede rede")).toBeInTheDocument();
    expect(screen.getByText("Sem item")).toBeInTheDocument();
    expect(screen.queryByText("Pede item alheio")).toBeNull();
    expect(removePills()).toHaveLength(0);
    cleanup();

    await renderScreen({ visao: "tabela", item: NIL_ID });
    expect(screen.getByText("Sem item")).toBeInTheDocument();
    expect(removePills()).toHaveLength(0);
  });

  it("sem nenhum item pedido no escopo não há seletor de Item", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Sem item",
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela" });

    const dialog = await openFilters();
    expect(
      within(dialog).queryByRole("radiogroup", { name: "Item" }),
    ).toBeNull();
    expect(
      within(dialog).getByRole("radiogroup", { name: "Status" }),
    ).toBeInTheDocument();
  });

  it("?item= além do teto de escolhas continua aplicado e com a opção no seletor", async () => {
    const { sector, ana } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Pede muitos itens",
    });
    let lastId = "";
    for (let index = 0; index <= CHOICE_LIST_LIMIT; index += 1) {
      const entry = await insertItem(db, {
        sectorId: sector.id,
        name: `Item ${String(index).padStart(3, "0")}`,
        kind: "stock",
      });
      await insertRequestItem(db, { requestId: created.id, itemId: entry.id });
      lastId = entry.id;
    }
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Sem item nenhum",
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela", item: lastId });

    expect(screen.getByText("Pede muitos itens")).toBeInTheDocument();
    expect(screen.queryByText("Sem item nenhum")).toBeNull();
    expect(
      screen.getByRole("button", { name: /^Remover filtro Item: Item 200 / }),
    ).toBeInTheDocument();
  }, 60_000);

  it("vazio com os filtros novos: texto de filtro e botão para limpar, sem link", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Solicitada",
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "lista", status: "cancelada" });

    expect(
      screen.getByText("Nenhuma solicitação com esses filtros."),
    ).toBeInTheDocument();
    const card = document.querySelector<HTMLElement>(
      '[data-slot="empty-card"]',
    );
    if (!card) throw new Error("o cartão do vazio não está na tela");
    expect(
      within(card).getByRole("button", { name: "Limpar filtros" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Limpar filtros" })).toBeNull();
  });

  it("admin: o item vale no escopo escolhido (setor ou todos)", async () => {
    const { sector, other, ana, bia } = await seed();
    const mine = await insertItem(db, {
      sectorId: sector.id,
      name: "Item do setor",
      kind: "stock",
    });
    const theirs = await insertItem(db, {
      sectorId: other.id,
      name: "Item do outro",
      kind: "stock",
    });
    const first = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Pede o do setor",
    });
    await insertRequestItem(db, { requestId: first.id, itemId: mine.id });
    const second = await insertRequest(db, {
      sectorId: other.id,
      createdBy: bia.id,
      description: "Pede o do outro",
    });
    await insertRequestItem(db, { requestId: second.id, itemId: theirs.id });
    admin();

    await renderScreen({ visao: "tabela", setor: "todos", item: theirs.id });
    expect(screen.getByText("Pede o do outro")).toBeInTheDocument();
    expect(screen.queryByText("Pede o do setor")).toBeNull();
    cleanup();

    // Escolhido o setor ao lado, o item do outro setor não existe no escopo: ignorado.
    await renderScreen({ visao: "tabela", setor: sector.id, item: theirs.id });
    expect(screen.getByText("Pede o do setor")).toBeInTheDocument();
    expect(screen.getByText("Pede o do setor")).toBeInTheDocument();
    expect(removePills()).toHaveLength(0);
  });

  it("as visões ficam dentro da área pendente (a .6 enquanto o servidor responde); cabeçalho, filtros e seletor de visão ficam fora, e o aviso mora logo depois", async () => {
    const { sector, ana, doca } = await seed();
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      destinationId: doca.id,
      description: "Rolos para a doca",
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "quadro" });

    const area = document.querySelector<HTMLElement>(
      '[data-slot="requests-pending-area"]',
    );
    expect(area).not.toBeNull();
    const pending = area as HTMLElement;
    expect(
      within(pending).getByRole("link", { name: "Rolos para a doca" }),
    ).toBeInTheDocument();
    expect(pending).not.toHaveAttribute("data-pending");
    expect(pending.style.opacity).toBe("1");
    for (const outside of [
      screen.getByRole("heading", { level: 1, name: "Solicitações" }),
      screen.getByRole("searchbox"),
      screen.getByRole("navigation", { name: "Visão" }),
    ]) {
      expect(pending.contains(outside)).toBe(false);
    }
    const live = pending.nextElementSibling;
    expect(live).toHaveAttribute("aria-live", "polite");
    expect(live).toHaveTextContent("");
  });

  it("o vazio filtrado também fica dentro da área pendente", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "lista", busca: "nada disso" });

    const area = document.querySelector<HTMLElement>(
      '[data-slot="requests-pending-area"]',
    );
    expect(area).not.toBeNull();
    expect(
      within(area as HTMLElement).getByText(
        "Nenhuma solicitação com esses filtros.",
      ),
    ).toBeInTheDocument();
  });

  it("sem setor ativo e com setor inativo não há o que filtrar: nenhuma área pendente", async () => {
    await insertSector(db, "Setor Parado", { active: false });
    admin();
    await renderScreen();
    expect(screen.getByText("Nenhum setor ativo.")).toBeInTheDocument();
    expect(
      document.querySelector('[data-slot="requests-pending-area"]'),
    ).toBeNull();
    cleanup();

    const sector = await insertSector(db, "Setor Inativo", { active: false });
    const ana = await insertUser(db, {
      role: "operator",
      sectorId: sector.id,
    });
    operator(sector.id, ana.id);
    await renderScreen();
    expect(screen.getByText("Seu setor está inativo.")).toBeInTheDocument();
    expect(
      document.querySelector('[data-slot="requests-pending-area"]'),
    ).toBeNull();
  });
});
