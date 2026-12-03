import type { PGlite } from "@electric-sql/pglite";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@/db";
import { authzOf } from "../../../test/authz";
import { spDate } from "../../../test/clock";
import { resetDb } from "../../../test/db";
import {
  insertRequest,
  insertSector,
  insertUser,
} from "../../../test/fixtures";
import { RequestsScreen } from "./RequestsScreen";

// Os vazios da tela (spec §6.7): o `EmptyCard` com a arte `vazio-lilac`, nos quatro casos, e o "Limpar
// filtros" do vazio como botão do escopo (replace). Arquivo próprio: o `replace` é hoistado aqui.

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  readRememberedSector: vi.fn(),
  replace: vi.fn(),
  client: undefined as PGlite | undefined,
}));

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
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    replace: mocks.replace,
  }),
  unstable_rethrow: () => {},
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

// 23/11/2026 14:30 em São Paulo. Só o Date é falso: o PGlite continua real.
const NOW = spDate("2026-11-23", "14:30");
const AVATAR = "/api/avatar/v2/vazio-lilac";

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
  return { sector, other, ana };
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

function emptyCard(): HTMLElement {
  const card = document.querySelector<HTMLElement>('[data-slot="empty-card"]');
  if (!card) throw new Error("o cartão do vazio não está na tela");
  return card;
}

describe("RequestsScreen: os vazios em EmptyCard", () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    if (mocks.client) await resetDb(mocks.client);
    mocks.requireUser.mockReset();
    mocks.readRememberedSector.mockReset();
    mocks.readRememberedSector.mockResolvedValue(undefined);
    mocks.replace.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("sem filtro: cartão do EmptyCard com h2, arte vazio-lilac, texto de 560 em leading 1,5 e sem ação", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);

    await renderScreen({ visao: "quadro" });

    const card = emptyCard();
    expect(card).toHaveAttribute("data-tone", "card");
    expect(card).toHaveClass("bg-card", "rounded-[32px]");
    expect(card).not.toHaveClass("border-dashed");
    expect(
      within(card).getByRole("heading", {
        level: 2,
        name: "Nenhuma solicitação para mostrar.",
      }),
    ).toBeInTheDocument();
    const description = within(card).getByText(
      "Aparecem aqui as abertas e as entregues ou canceladas nos últimos 30 dias. Use “Nova solicitação” para criar uma.",
    );
    expect(description).toHaveClass("leading-[1.5]", "text-pretty");
    expect(description.parentElement).toHaveClass("max-w-[560px]");
    expect(card.querySelector("img")).toHaveAttribute("src", AVATAR);
    expect(within(card).queryByRole("button")).toBeNull();
    expect(within(card).queryByRole("link")).toBeNull();
  });

  it("sem filtro na Tabela: só a segunda frase", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela" });

    const card = emptyCard();
    expect(
      within(card).getByText("Use “Nova solicitação” para criar uma."),
    ).toBeInTheDocument();
    expect(within(card).queryByText(/Aparecem aqui/)).toBeNull();
  });

  it("com filtro: o Limpar filtros do cartão é um botão (h-12, primário), nunca um link, e limpa por replace mantendo a visão", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "lista", busca: "nada disso" });

    const card = emptyCard();
    expect(
      within(card).getByRole("heading", {
        level: 2,
        name: "Nenhuma solicitação com esses filtros.",
      }),
    ).toBeInTheDocument();
    expect(
      within(card).getByText("Mude ou limpe os filtros para ver mais."),
    ).toBeInTheDocument();
    expect(card.querySelector("img")).toHaveAttribute("src", AVATAR);
    const clear = within(card).getByRole("button", { name: "Limpar filtros" });
    expect(clear).toHaveAttribute("type", "button");
    expect(clear).toHaveClass("h-12", "rounded-full", "bg-primary");
    expect(screen.queryByRole("link", { name: "Limpar filtros" })).toBeNull();

    await userEvent.click(clear);

    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith("/solicitacoes?visao=lista", {
      scroll: false,
    });
  });

  it("admin com setor escolhido: limpar mantém a visão e o setor", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    admin();

    await renderScreen({
      setor: sector.id,
      visao: "tabela",
      status: "cancelada",
    });

    await userEvent.click(
      within(emptyCard()).getByRole("button", { name: "Limpar filtros" }),
    );

    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(
      `/solicitacoes?visao=tabela&setor=${sector.id}`,
      { scroll: false },
    );
  });

  it("operador com ?setor= de outro setor: o vazio é o do próprio setor e limpar nunca escreve setor", async () => {
    const { sector, other, ana } = await seed();
    await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    operator(sector.id, ana.id);

    await renderScreen({
      setor: other.id,
      visao: "lista",
      busca: "nada disso",
    });

    await userEvent.click(
      within(emptyCard()).getByRole("button", { name: "Limpar filtros" }),
    );

    expect(mocks.replace).toHaveBeenCalledWith("/solicitacoes?visao=lista", {
      scroll: false,
    });
    expect(mocks.replace.mock.calls[0]?.[0]).not.toContain("setor=");
  });

  it("busca acima do limite (200 caracteres) corta em 80 e ainda é um filtro: o vazio é o de filtros, e limpar zera a busca", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    operator(sector.id, ana.id);

    await renderScreen({ busca: "a".repeat(200) });

    const card = emptyCard();
    expect(
      within(card).getByRole("heading", {
        level: 2,
        name: "Nenhuma solicitação com esses filtros.",
      }),
    ).toBeInTheDocument();
    await userEvent.click(
      within(card).getByRole("button", { name: "Limpar filtros" }),
    );
    expect(mocks.replace).toHaveBeenCalledWith("/solicitacoes", {
      scroll: false,
    });
  });

  it("setor inativo (operador): cartão com h2, texto e a arte, sem ação", async () => {
    const sector = await insertSector(db, "Setor Parado", { active: false });
    const ana = await insertUser(db, {
      role: "operator",
      sectorId: sector.id,
    });
    operator(sector.id, ana.id);

    await renderScreen();

    const card = emptyCard();
    expect(
      within(card).getByRole("heading", {
        level: 2,
        name: "Seu setor está inativo.",
      }),
    ).toBeInTheDocument();
    expect(
      within(card).getByText("Peça a um administrador para reativá-lo."),
    ).toBeInTheDocument();
    expect(card.querySelector("img")).toHaveAttribute("src", AVATAR);
    expect(within(card).queryByRole("button")).toBeNull();
    expect(within(card).queryByRole("link")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Nova solicitação" }),
    ).toBeNull();
  });

  it("admin sem setor ativo: cartão com h2 e o link Ir para Setores no botão primário de 48", async () => {
    await insertSector(db, "Setor Parado", { active: false });
    admin();

    await renderScreen();

    const card = emptyCard();
    expect(
      within(card).getByRole("heading", {
        level: 2,
        name: "Nenhum setor ativo.",
      }),
    ).toBeInTheDocument();
    const link = within(card).getByRole("link", { name: "Ir para Setores" });
    expect(link).toHaveAttribute("href", "/admin/setores");
    expect(link).toHaveClass("h-12", "rounded-full", "bg-primary");
    expect(card.querySelector("img")).toHaveAttribute("src", AVATAR);
  });
});
