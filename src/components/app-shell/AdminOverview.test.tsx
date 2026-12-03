import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AdminOverview } from "@/components/app-shell/AdminOverview";
import type { AdminHubExtras } from "@/features/admin/hub";
import type { AdminOverviewCounts } from "@/features/admin/overview";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  getAdminOverviewCounts: vi.fn(),
  getAdminHubExtras: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock("@/db", () => ({ db: { marca: "db" } }));
vi.mock("@/features/admin/overview", () => ({
  getAdminOverviewCounts: mocks.getAdminOverviewCounts,
}));
vi.mock("@/features/admin/hub", () => ({
  HUB_TEAM_AVATARS: 6,
  getAdminHubExtras: mocks.getAdminHubExtras,
}));

function counts(
  overrides: Partial<AdminOverviewCounts> = {},
): AdminOverviewCounts {
  return {
    sectors: 3,
    shifts: 7,
    items: 12,
    destinations: 4,
    people: 9,
    pendingInvites: 2,
    ...overrides,
  };
}

function extras(overrides: Partial<AdminHubExtras> = {}): AdminHubExtras {
  return {
    sectorColors: ["lilac", "peach", "sky"],
    teamIds: ["p1", "p2", "p3", "p4", "p5", "p6"],
    ...overrides,
  };
}

async function renderOverview(
  overrides: Partial<AdminOverviewCounts> = {},
  hub: Partial<AdminHubExtras> = {},
) {
  mocks.requireAdmin.mockResolvedValue({ role: "admin" });
  mocks.getAdminOverviewCounts.mockResolvedValue(counts(overrides));
  mocks.getAdminHubExtras.mockResolvedValue(extras(hub));
  render(await AdminOverview());
}

function card(title: string): HTMLElement {
  return screen.getByRole("link", { name: new RegExp(`^${title}:`) });
}

function avatars(link: HTMLElement): number {
  return link.querySelectorAll('[data-slot="user-avatar"]').length;
}

describe("AdminOverview", () => {
  beforeEach(() => {
    mocks.requireAdmin.mockReset();
    mocks.getAdminOverviewCounts.mockReset();
    mocks.getAdminHubExtras.mockReset();
  });

  it("admin vê o título, o texto e a lista Cadastros com um cartão link para cada cadastro", async () => {
    await renderOverview();

    expect(
      screen.getByRole("heading", { level: 1, name: "Administração" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Cadastros que a passagem de turno usa."),
    ).toBeInTheDocument();

    const list = screen.getByRole("list", { name: "Cadastros" });
    const expected = [
      [
        "Equipe: 9 pessoas ativas, 2 convites pendentes",
        "/admin/equipe",
        "Pessoas, papéis e convites.",
      ],
      ["Setores: 3 ativos", "/admin/setores", "Onde cada pessoa trabalha."],
      ["Turnos: 7 ativos", "/admin/turnos", "Horários de cada setor."],
      ["Itens: 12 ativos", "/admin/itens", "O que se conta na passagem."],
      ["Destinos: 4 ativos", "/admin/destinos", "Para onde os pedidos vão."],
    ] as const;
    for (const [name, href, description] of expected) {
      const link = within(list).getByRole("link", { name });
      expect(link).toHaveAttribute("href", href);
      expect(within(link).getByText(description)).toBeInTheDocument();
    }
    expect(within(list).getAllByRole("link")).toHaveLength(5);
  });

  it("consulta as contagens com o banco e a hora atual, e o hub com o banco", async () => {
    await renderOverview();

    expect(mocks.getAdminOverviewCounts).toHaveBeenCalledTimes(1);
    const [db, now] = mocks.getAdminOverviewCounts.mock.calls[0] ?? [];
    expect(db).toEqual({ marca: "db" });
    expect(now).toBeInstanceOf(Date);
    expect(mocks.getAdminHubExtras).toHaveBeenCalledTimes(1);
    expect(mocks.getAdminHubExtras.mock.calls[0]?.[0]).toEqual({ marca: "db" });
  });

  it("zero: tudo no plural, nunca vazio, e o primeiro acesso ainda mostra os cartões", async () => {
    await renderOverview(
      {
        sectors: 0,
        shifts: 0,
        items: 0,
        destinations: 0,
        people: 0,
        pendingInvites: 0,
      },
      { sectorColors: [], teamIds: [] },
    );

    expect(
      screen.getByRole("link", { name: "Equipe: 0 pessoas ativas" }),
    ).toBeInTheDocument();
    for (const title of ["Setores", "Turnos", "Itens", "Destinos"]) {
      expect(
        screen.getByRole("link", { name: `${title}: 0 ativos` }),
      ).toBeInTheDocument();
    }
  });

  it("um: singular em cada cartão, inclusive o convite da Equipe", async () => {
    await renderOverview(
      {
        sectors: 1,
        shifts: 1,
        items: 1,
        destinations: 1,
        people: 1,
        pendingInvites: 1,
      },
      { sectorColors: ["green"], teamIds: ["p1"] },
    );

    expect(
      screen.getByRole("link", {
        name: "Equipe: 1 pessoa ativa, 1 convite pendente",
      }),
    ).toBeInTheDocument();
    for (const title of ["Setores", "Turnos", "Itens", "Destinos"]) {
      expect(
        screen.getByRole("link", { name: `${title}: 1 ativo` }),
      ).toBeInTheDocument();
    }
  });

  it("Equipe: o selo de convites aparece só com pelo menos um, e o nome acessível acompanha", async () => {
    await renderOverview({ people: 1, pendingInvites: 5 });
    expect(
      within(card("Equipe")).getByText("5 convites pendentes"),
    ).toBeInTheDocument();
    expect(card("Equipe")).toHaveAccessibleName(
      "Equipe: 1 pessoa ativa, 5 convites pendentes",
    );
  });

  it("Equipe sem convites pendentes: nenhum selo e o nome acessível termina na contagem", async () => {
    await renderOverview({ pendingInvites: 0 });

    expect(
      within(card("Equipe")).queryByText(/pendente/),
    ).not.toBeInTheDocument();
    expect(card("Equipe")).toHaveAccessibleName("Equipe: 9 pessoas ativas");
  });

  it("Equipe: a pilha mostra no máximo 6 avatares, mesmo que cheguem mais", async () => {
    await renderOverview(
      {},
      { teamIds: ["p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8"] },
    );

    expect(avatars(card("Equipe"))).toBe(6);
  });

  it("Equipe: com 3 pessoas, 3 avatares", async () => {
    await renderOverview({ people: 3 }, { teamIds: ["p1", "p2", "p3"] });

    expect(avatars(card("Equipe"))).toBe(3);
  });

  it("Setores: uma bolinha por setor ativo, só no cartão Setores", async () => {
    await renderOverview(
      { sectors: 4 },
      { sectorColors: ["lilac", "peach", "peach", "green"] },
    );

    const dots = '[data-slot="hub-sector-dot"]';
    expect(card("Setores").querySelectorAll(dots)).toHaveLength(4);
    for (const title of ["Equipe", "Turnos", "Itens", "Destinos"]) {
      expect(card(title).querySelectorAll(dots)).toHaveLength(0);
    }
  });

  it("com setor ativo nenhum cartão traz selo de estado", async () => {
    await renderOverview();

    expect(screen.queryByText("Comece aqui")).not.toBeInTheDocument();
    expect(screen.queryByText("Precisa de um setor")).not.toBeInTheDocument();
  });

  it("primeiro acesso (nenhum setor ativo): Comece aqui em Setores, Precisa de um setor em Turnos e Itens, a Equipe só com o próprio administrador e sem selo", async () => {
    await renderOverview(
      {
        sectors: 0,
        shifts: 0,
        items: 0,
        destinations: 0,
        people: 1,
        pendingInvites: 0,
      },
      { sectorColors: [], teamIds: ["admin1"] },
    );

    expect(
      within(card("Setores")).getByText("Comece aqui"),
    ).toBeInTheDocument();
    expect(
      within(card("Turnos")).getByText("Precisa de um setor"),
    ).toBeInTheDocument();
    expect(
      within(card("Itens")).getByText("Precisa de um setor"),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Precisa de um setor")).toHaveLength(2);
    expect(screen.getAllByText("Comece aqui")).toHaveLength(1);

    const team = card("Equipe");
    expect(team).toHaveAccessibleName("Equipe: 1 pessoa ativa");
    expect(avatars(team)).toBe(1);
    expect(within(team).queryByText(/pendente/)).not.toBeInTheDocument();
    expect(
      within(card("Destinos")).queryByText(/aqui|setor/i),
    ).not.toBeInTheDocument();
  });

  it("operador: requireAdmin lança (notFound), nada é renderizado e o banco não é lido", async () => {
    mocks.requireAdmin.mockRejectedValue(
      new Error("NEXT_HTTP_ERROR_FALLBACK;404"),
    );

    await expect(AdminOverview()).rejects.toThrow(
      "NEXT_HTTP_ERROR_FALLBACK;404",
    );
    expect(mocks.getAdminOverviewCounts).not.toHaveBeenCalled();
    expect(mocks.getAdminHubExtras).not.toHaveBeenCalled();
  });

  it("falha ao ler as contagens propaga o erro (vai para o error boundary)", async () => {
    mocks.requireAdmin.mockResolvedValue({ role: "admin" });
    mocks.getAdminOverviewCounts.mockRejectedValue(new Error("banco fora"));
    mocks.getAdminHubExtras.mockResolvedValue(extras());

    await expect(AdminOverview()).rejects.toThrow("banco fora");
  });

  it("falha ao ler o hub (cores e avatares) também propaga o erro", async () => {
    mocks.requireAdmin.mockResolvedValue({ role: "admin" });
    mocks.getAdminOverviewCounts.mockResolvedValue(counts());
    mocks.getAdminHubExtras.mockRejectedValue(new Error("banco fora"));

    await expect(AdminOverview()).rejects.toThrow("banco fora");
  });
});
