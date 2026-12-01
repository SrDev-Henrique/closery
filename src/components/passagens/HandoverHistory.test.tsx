import type { PGlite } from "@electric-sql/pglite";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { chooseSectorAction } from "@/app/(app)/actions";
import { db } from "@/db";
import { shift as shiftTable } from "@/db/schema/catalog";
import { listActiveSectors } from "@/features/admin/sectors";
import { authzOf } from "../../../test/authz";
import { spDate } from "../../../test/clock";
import { resetDb } from "../../../test/db";
import {
  deactivateSector,
  insertHandover,
  insertHandoverCorrection,
  insertHandoverItem,
  insertItem,
  insertSector,
  insertShift,
  insertUser,
} from "../../../test/fixtures";
import { HandoverHistory } from "./HandoverHistory";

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
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, push: vi.fn() }),
}));

const NOW = spDate("2026-11-21", "14:30");
const LONG_AGO = new Date("2026-01-01T00:00:00Z");

async function renderHistory(search: Record<string, string> = {}) {
  render(await HandoverHistory({ searchParams: Promise.resolve(search) }));
}

async function seed() {
  const sector = await insertSector(db, "Setor Teste");
  const other = await insertSector(db, "Setor Outro");
  const morning = await insertShift(db, {
    sectorId: sector.id,
    name: "Turno Manhã",
    startsAt: "06:00",
    endsAt: "14:00",
    createdAt: LONG_AGO,
  });
  const otherShift = await insertShift(db, {
    sectorId: other.id,
    name: "Turno Outro",
    startsAt: "06:00",
    endsAt: "14:00",
    createdAt: LONG_AGO,
  });
  const ana = await insertUser(db, {
    role: "operator",
    sectorId: sector.id,
    name: "Ana Teste",
  });
  const bia = await insertUser(db, {
    role: "operator",
    sectorId: sector.id,
    name: "Bia Teste",
  });
  return { sector, other, morning, otherShift, ana, bia };
}

describe("HandoverHistory — composição do visual", () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    if (mocks.client) await resetDb(mocks.client);
    mocks.requireUser.mockReset();
    mocks.readRememberedSector.mockReset();
    mocks.replace.mockReset();
    mocks.readRememberedSector.mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("operador: hero, sem seletor, resumo com contagem e linhas com selos", async () => {
    const { sector, morning, otherShift, other, ana, bia } = await seed();
    const confirmed = await insertHandover(db, {
      sectorId: sector.id,
      shiftId: morning.id,
      operationalDate: "2026-11-19",
      status: "confirmed",
      deliveredBy: ana.id,
      confirmedBy: bia.id,
      deliveredAt: new Date("2026-11-19T17:00:00Z"),
    });
    await insertHandoverCorrection(db, {
      handoverId: confirmed.id,
      field: "occurrences_text",
      correctedBy: bia.id,
    });
    await insertHandover(db, {
      sectorId: sector.id,
      shiftId: morning.id,
      operationalDate: "2026-11-20",
      status: "delivered",
      deliveredBy: ana.id,
      deliveredAt: new Date("2026-11-20T17:00:00Z"),
    });
    await insertHandover(db, {
      sectorId: other.id,
      shiftId: otherShift.id,
      operationalDate: "2026-11-20",
      status: "delivered",
      deliveredBy: ana.id,
    });
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id, userId: bia.id }),
    );

    await renderHistory({ setor: other.id });

    expect(
      screen.getByRole("heading", { level: 1, name: "Passagens" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("radiogroup", { name: "Setor" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/Período:/)).toHaveTextContent(
      "Período: 15/11/2026 a 21/11/2026",
    );
    expect(screen.getByText(/Período:/)).toHaveClass(
      "font-mono",
      "font-medium",
      "leading-[normal]",
    );
    expect(screen.getByText(/^\d+ passagens?$/)).toBeInTheDocument();
    const rows = screen
      .getAllByRole("listitem")
      .map((item) => item.textContent);
    expect(rows[0]).toContain("Sem passagem");
    expect(rows[0]).toContain("06:00–14:00");
    expect(
      rows.some((text) => text?.includes("Aguardando recebimento")),
      rows.join(" | "),
    ).toBe(true);
    expect(
      rows.some((text) => text?.includes("Confirmada por Bia Teste")),
    ).toBe(true);
    expect(rows.some((text) => text?.includes("Corrigida"))).toBe(true);
    expect(screen.queryByText("Turno Outro")).not.toBeInTheDocument();
    expect(screen.queryByText("Aplicar filtros")).not.toBeInTheDocument();
  });

  it("admin em Todos: seletor fit, chip de setor na linha e sem filtro de turno", async () => {
    const { other, otherShift, ana } = await seed();
    await insertHandover(db, {
      sectorId: other.id,
      shiftId: otherShift.id,
      operationalDate: "2026-11-20",
      status: "delivered",
      deliveredBy: ana.id,
      deliveredAt: new Date("2026-11-20T17:00:00Z"),
    });
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));

    await renderHistory({ setor: "todos", situacao: "aguardando" });

    const picker = screen.getByRole("radiogroup", { name: "Setor" });
    expect(picker).toHaveAttribute("data-layout", "fit");
    expect(
      within(picker).getByRole("radio", { name: "Todos os setores" }),
    ).toHaveAttribute("aria-checked", "true");
    expect(
      screen.queryByRole("combobox", { name: "Turno" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("listitem")).toHaveTextContent("Setor Outro");
  });

  it("admin com setor escolhido oferece turno e item daquele setor", async () => {
    const { sector, other } = await seed();
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));
    mocks.readRememberedSector.mockResolvedValue(other.id);

    await renderHistory({ situacao: "sem-passagem" });

    const turno = screen.getByRole("combobox", { name: "Turno" });
    await userEvent.click(turno);
    expect(
      await screen.findByRole("option", { name: "Turno Outro" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Turno Manhã")).not.toBeInTheDocument();
    expect(sector.id).not.toBe(other.id);
  });

  it("?turno= de outro setor ou inexistente é ignorado: sem UUID na tela e sem contar como filtro", async () => {
    const { sector, otherShift, ana } = await seed();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id, userId: ana.id }),
    );
    const missing = "99999999-9999-4999-8999-999999999999";

    for (const turno of [otherShift.id, missing]) {
      cleanup();
      await renderHistory({ turno });
      expect(document.body.textContent).not.toContain(turno);
      expect(screen.getByRole("combobox", { name: "Turno" })).toHaveTextContent(
        "Todos os turnos",
      );
      // Sem filtro ativo o botão do celular não leva contagem.
      expect(
        screen.getByRole("button", { name: "Filtros" }),
      ).toBeInTheDocument();
    }
  });

  it("?turno= válido do setor continua aplicado", async () => {
    const { sector, morning, ana } = await seed();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id, userId: ana.id }),
    );
    await renderHistory({ turno: morning.id });
    expect(screen.getByRole("combobox", { name: "Turno" })).toHaveTextContent(
      "Turno Manhã",
    );
    expect(
      screen.getByRole("button", { name: "Filtros (1 ativo)" }),
    ).toBeInTheDocument();
  });

  it("os controles dos filtros seguem a URL: depois de 'Limpar filtros' ou da troca de setor, De/Até e o turno mostram a URL nova", async () => {
    const { sector, other, morning } = await seed();
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));
    const periodRadio = (name: string) =>
      within(screen.getByRole("radiogroup", { name: "Período" })).getByRole(
        "radio",
        { name },
      );

    const { rerender } = render(
      await HandoverHistory({
        searchParams: Promise.resolve({
          setor: sector.id,
          turno: morning.id,
          periodo: "intervalo",
          de: "2026-11-10",
          ate: "2026-11-12",
        }),
      }),
    );
    expect(screen.getByRole("combobox", { name: "Turno" })).toHaveTextContent(
      "Turno Manhã",
    );
    expect(screen.getByLabelText("De")).toHaveValue("2026-11-10");
    expect(screen.getByLabelText("Até")).toHaveValue("2026-11-12");

    // Troca de setor com datas novas: nenhum valor do setor e do intervalo antigos sobra.
    rerender(
      await HandoverHistory({
        searchParams: Promise.resolve({
          setor: other.id,
          periodo: "intervalo",
          de: "2026-11-01",
          ate: "2026-11-02",
        }),
      }),
    );
    expect(screen.getByLabelText("De")).toHaveValue("2026-11-01");
    expect(screen.getByLabelText("Até")).toHaveValue("2026-11-02");
    expect(screen.getByRole("combobox", { name: "Turno" })).toHaveTextContent(
      "Todos os turnos",
    );

    // Limpar filtros: URL só com o setor. O Período volta ao padrão e o Intervalo some.
    rerender(
      await HandoverHistory({
        searchParams: Promise.resolve({ setor: other.id }),
      }),
    );
    expect(periodRadio("Últimos 7 dias")).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(periodRadio("Intervalo")).toHaveAttribute("aria-checked", "false");
    expect(screen.queryByLabelText("De")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Até")).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Turno" })).toHaveTextContent(
      "Todos os turnos",
    );
  });

  it("sem passagens: card vazio com Limpar filtros e sem paginação", async () => {
    const { sector } = await seed();
    await db.update(shiftTable).set({ active: false });
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id, userId: "u" }),
    );
    await renderHistory({ periodo: "30" });
    expect(
      screen.getByRole("heading", { name: "Nenhuma passagem neste período." }),
    ).toBeInTheDocument();
    const card = screen
      .getByRole("heading", { name: "Nenhuma passagem neste período." })
      .closest(".bg-card");
    if (!(card instanceof HTMLElement)) throw new Error("cartão do vazio");
    const clear = within(card).getByRole("button", { name: "Limpar filtros" });
    expect(clear).toHaveAttribute("type", "button");
    expect(clear).toHaveClass("h-12", "bg-primary", "rounded-full");
    expect(
      screen.queryByRole("navigation", { name: "Paginação" }),
    ).not.toBeInTheDocument();
  });

  it("a lista e a paginação ficam dentro da área que escurece enquanto o servidor responde", async () => {
    const { sector, ana } = await seed();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id, userId: ana.id }),
    );
    await renderHistory({ periodo: "30" });
    const area = document.querySelector('[data-slot="history-pending-area"]');
    expect(area).not.toBeNull();
    expect(area).not.toHaveAttribute("data-pending");
    expect(
      within(area as HTMLElement).getAllByRole("listitem").length,
    ).toBeGreaterThan(0);
    // O resumo e a contagem ficam fora: não escurecem.
    expect(area).not.toContainElement(screen.getByText(/^\d+ passagens?$/));
    expect(area).not.toContainElement(screen.getByText(/Período:/));
  });

  it("sem passagens com filtro ativo: o 'Limpar filtros' do vazio é botão, usa replace e preserva o setor", async () => {
    const { sector } = await seed();
    await db.update(shiftTable).set({ active: false });
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));
    await renderHistory({ setor: sector.id, periodo: "30" });

    const buttons = screen.getAllByRole("button", { name: "Limpar filtros" });
    expect(buttons).toHaveLength(2); // a da barra e a do vazio
    expect(
      screen.queryByRole("link", { name: "Limpar filtros" }),
    ).not.toBeInTheDocument();
    await userEvent.click(buttons[1] as HTMLElement);
    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(`/passagens?setor=${sector.id}`);
  });

  it("o vazio e as linhas usam a rota de avatar, nunca data URI", async () => {
    const { sector, morning, ana, bia } = await seed();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id, userId: bia.id }),
    );
    await db.update(shiftTable).set({ active: false });
    await renderHistory({ periodo: "30" });
    expect(
      document.querySelector('img[src="/api/avatar/v1/vazio-lilac"]'),
    ).not.toBeNull();
    cleanup();

    await db.update(shiftTable).set({ active: true });
    await insertHandover(db, {
      sectorId: sector.id,
      shiftId: morning.id,
      operationalDate: "2026-11-20",
      status: "confirmed",
      deliveredBy: ana.id,
      confirmedBy: bia.id,
      deliveredAt: new Date("2026-11-20T17:00:00Z"),
    });
    await renderHistory();
    expect(
      document.querySelector(`img[src="/api/avatar/v1/${ana.id}"]`),
    ).not.toBeNull();
    expect(document.body.innerHTML).not.toContain("data:image/svg+xml");
  });

  it("paginação numerada: 20 por página, com o período e o setor nos links, e a página 2 com o resto", async () => {
    const { sector } = await seed();
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));

    // O turno é antigo e 21/11 14:30 já passou das 14:00: 30 dias = 30 linhas "Sem passagem".
    await renderHistory({ setor: sector.id, periodo: "30" });

    expect(screen.getAllByRole("listitem")).toHaveLength(20);
    expect(screen.getByText("Mostrando 1–20 de 30")).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Paginação" });
    const link = within(nav).getByRole("link", { name: "Página 2" });
    const url = new URL(link.getAttribute("href") ?? "", "http://x");
    expect(url.pathname).toBe("/passagens");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      periodo: "30",
      setor: sector.id,
      pagina: "2",
    });
    expect(within(nav).getByRole("link", { name: "Página 1" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    cleanup();

    await renderHistory({ setor: sector.id, periodo: "30", pagina: "2" });
    expect(screen.getAllByRole("listitem")).toHaveLength(10);
    expect(screen.getByText("Mostrando 21–30 de 30")).toBeInTheDocument();
  });

  it("página 999 cai na última e 0 ou lixo na primeira: nunca lista vazia por engano", async () => {
    const { sector } = await seed();
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));

    await renderHistory({ setor: sector.id, periodo: "30", pagina: "999" });
    expect(screen.getAllByRole("listitem")).toHaveLength(10);
    expect(screen.getByText("Mostrando 21–30 de 30")).toBeInTheDocument();
    cleanup();

    for (const pagina of ["0", "-3", "abc"]) {
      await renderHistory({ setor: sector.id, periodo: "30", pagina });
      expect(screen.getAllByRole("listitem")).toHaveLength(20);
      expect(screen.getByText("Mostrando 1–20 de 30")).toBeInTheDocument();
      cleanup();
    }
  });

  it("setor inativo do operador mostra o aviso, sem lista", async () => {
    const { sector } = await seed();
    await deactivateSector(db, sector.id);
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id, userId: "u" }),
    );
    await renderHistory();
    expect(screen.getByText("Seu setor está inativo.")).toBeInTheDocument();
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });
});

describe("HandoverHistory — o hero, as distâncias e o invólucro (spec §6.1)", () => {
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
    cleanup();
    vi.useRealTimers();
  });

  const slot = (name: string) =>
    document.querySelector<HTMLElement>(`[data-slot="${name}"]`);

  it("o hero é o PageHero: um só h1 com as três classes, pt-7 e o botão de filtros dentro dele (só no celular)", async () => {
    const { sector, ana } = await seed();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id, userId: ana.id }),
    );
    await renderHistory();

    const h1 = screen.getByRole("heading", { level: 1, name: "Passagens" });
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(h1).toHaveClass(
      "text-[72px]",
      "max-md:text-[44px]",
      "md:@max-[899px]/main:text-[60px]",
      "break-words",
    );
    const hero = h1.closest("section");
    expect(hero).toHaveClass("pt-7", "max-md:pt-3");
    expect(
      screen.getByText(
        "Histórico de passagens de turno, do dia mais recente ao mais antigo.",
      ),
    ).toBeInTheDocument();
    const filters = screen.getByRole("button", { name: "Filtros" });
    expect(hero).toContainElement(filters);
    expect(filters.closest(".md\\:hidden")).not.toBeNull();
  });

  it("admin: o seletor está a 28 (20 no celular) da descrição, a barra a 32, o resumo a 24 e a lista a 16", async () => {
    const { sector } = await seed();
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));
    await renderHistory({ setor: sector.id });

    expect(slot("history-picker")).toHaveClass("mt-7", "max-md:mt-5");
    expect(
      within(slot("history-picker") as HTMLElement).getByRole("radiogroup", {
        name: "Setor",
      }),
    ).toBeInTheDocument();
    expect(slot("history-filters-bar")).toHaveClass("mt-8", "max-md:hidden");
    expect(slot("history-summary")).toHaveClass("mt-6", "items-baseline");
    expect(slot("history-summary")?.querySelector("p")).toHaveClass(
      "leading-[normal]",
    );
    expect(slot("history-list")).toHaveClass("pt-4");
    // Sem gap no contêiner da tela: a distância é de cada bloco.
    const shell = slot("history-summary")?.parentElement;
    expect(shell?.className).not.toMatch(/\bgap-/);
  });

  it("operador: sem o seletor; a barra continua a 32 da descrição e o resumo a 24", async () => {
    const { sector, ana } = await seed();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id, userId: ana.id }),
    );
    await renderHistory();

    expect(slot("history-picker")).toBeNull();
    expect(slot("history-filters-bar")).toHaveClass("mt-8", "max-md:hidden");
    expect(slot("history-summary")).toHaveClass("mt-6");
  });

  it("lista → paginação: os 32px da lista à paginação vêm só do mt-8 (a área da lista não tem gap) e os grupos ficam a 28", async () => {
    const { sector, ana } = await seed();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id, userId: ana.id }),
    );
    // 30 dias com um turno encerrado: 30 linhas "sem passagem", 2 páginas.
    await renderHistory({ periodo: "30" });

    const nav = screen.getByRole("navigation", { name: "Paginação" });
    expect(nav).toHaveClass("mt-8");
    const list = slot("history-list") as HTMLElement;
    expect(list).toContainElement(nav);
    expect(list.className).not.toMatch(/\bgap-/);
    const groups = nav.previousElementSibling;
    expect(groups).toHaveClass("flex", "flex-col", "gap-7");
  });

  it("os três vazios usam o mesmo invólucro do hero (nada pula ao trocar de estado)", async () => {
    const { sector, other } = await seed();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id, userId: "u" }),
    );
    await deactivateSector(db, sector.id);
    await deactivateSector(db, other.id);
    await renderHistory();
    expect(
      screen.getByRole("heading", { level: 1 }).closest("section"),
    ).toHaveClass("pt-7", "max-md:pt-3");
    expect(slot("history-empty")).toHaveClass("mt-7", "max-md:mt-5");
    expect(
      screen.getByRole("heading", { name: "Seu setor está inativo." }),
    ).toBeInTheDocument();
    cleanup();

    // Admin sem nenhum setor ativo.
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));
    await renderHistory();
    expect(
      screen
        .getByRole("heading", { level: 1, name: "Passagens" })
        .closest("section"),
    ).toHaveClass("pt-7", "max-md:pt-3");
    expect(slot("history-empty")).toHaveClass("mt-7", "max-md:mt-5");
    expect(
      screen.getByRole("heading", { name: "Nenhum setor ativo." }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ir para Setores" }),
    ).toHaveAttribute("href", "/admin/setores");
  });

  it("os setores aparecem na ordem de listActiveSectors (alfabética), não na da paleta", async () => {
    // Na paleta a ordem seria Zeta (lilás), Alfa (rosa); alfabética: Alfa, Zeta.
    await insertSector(db, "Zeta", { color: "lilac" });
    const alfa = await insertSector(db, "Alfa", { color: "pink" });
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));
    await renderHistory({ setor: alfa.id });

    const picker = screen.getByRole("radiogroup", { name: "Setor" });
    expect(
      within(picker)
        .getAllByRole("radio")
        .map((radio) => radio.getAttribute("aria-label")),
    ).toEqual(["Alfa", "Zeta", "Todos os setores"]);
  });
});

// A URL é a única fonte dos filtros: item, turno e situação vindos dela, ativos e inativos, e o que
// o servidor ignora (de outro setor, inexistente, "Todos"). Casos que o PR #10 perdeu (PA-16).
describe("HandoverHistory — filtros que vêm da URL (PA-16)", () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    if (mocks.client) await resetDb(mocks.client);
    mocks.requireUser.mockReset();
    mocks.replace.mockReset();
    mocks.readRememberedSector.mockReset();
    mocks.readRememberedSector.mockResolvedValue(undefined);
    vi.mocked(chooseSectorAction).mockReset();
    vi.mocked(chooseSectorAction).mockResolvedValue({ ok: true });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  const NIL_ID = "00000000-0000-4000-8000-000000000000";

  async function seedItems() {
    const world = await seed();
    const { sector, morning, ana, bia } = world;
    const antigo = await insertShift(db, {
      sectorId: sector.id,
      name: "Turno Antigo",
      startsAt: "10:00",
      endsAt: "12:00",
      active: false,
      createdAt: LONG_AGO,
    });
    const rede = await insertItem(db, {
      sectorId: sector.id,
      name: "Rede de proteção",
      unit: "rede",
      kind: "control",
    });
    const cinta = await insertItem(db, {
      sectorId: sector.id,
      name: "Cinta antiga",
      unit: "peça",
      kind: "control",
      active: false,
    });
    const withRede = await insertHandover(db, {
      sectorId: sector.id,
      shiftId: morning.id,
      operationalDate: "2026-11-19",
      status: "confirmed",
      deliveredBy: ana.id,
      confirmedBy: bia.id,
      deliveredAt: new Date("2026-11-19T17:00:00Z"),
    });
    await insertHandoverItem(db, {
      handoverId: withRede.id,
      itemId: rede.id,
      quantity: 4,
      snapshot: true,
    });
    const withCinta = await insertHandover(db, {
      sectorId: sector.id,
      shiftId: antigo.id,
      operationalDate: "2026-11-20",
      status: "delivered",
      deliveredBy: ana.id,
      deliveredAt: new Date("2026-11-20T17:00:00Z"),
    });
    await insertHandoverItem(db, {
      handoverId: withCinta.id,
      itemId: cinta.id,
      quantity: 2,
      snapshot: true,
    });
    return { ...world, antigo, rede, cinta };
  }

  const rows = () => screen.queryAllByRole("listitem");
  const pill = (name: string) => screen.getByRole("combobox", { name });

  it("?item= de um item ativo filtra as passagens e a pílula mostra o item", async () => {
    const { sector, rede } = await seedItems();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id }),
    );

    await renderHistory({ item: rede.id });

    expect(rows()).toHaveLength(1);
    expect(screen.getByText("19/11/2026")).toBeInTheDocument();
    expect(pill("Item")).toHaveTextContent("Rede de proteção (rede)");
    expect(
      screen.getByRole("button", { name: "Filtros (1 ativo)" }),
    ).toBeInTheDocument();
  });

  it("item inativo escolhido pela URL: a lista aplica e a pílula e a opção marcada mostram '(inativo)' (C-4)", async () => {
    const { sector, cinta } = await seedItems();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id }),
    );

    await renderHistory({ item: cinta.id });

    expect(rows()).toHaveLength(1);
    expect(screen.getByText("20/11/2026")).toBeInTheDocument();
    expect(pill("Item")).toHaveTextContent("Cinta antiga (peça) (inativo)");
    await userEvent.click(pill("Item"));
    expect(
      await screen.findByRole("option", {
        name: "Cinta antiga (peça) (inativo)",
        selected: true,
      }),
    ).toBeInTheDocument();
  });

  it("turno inativo escolhido pela URL: a lista aplica e a pílula e a opção marcada mostram '(inativo)' (C-4)", async () => {
    const { sector, antigo } = await seedItems();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id }),
    );

    await renderHistory({ turno: antigo.id });

    expect(rows()).toHaveLength(1);
    expect(rows()[0]).toHaveTextContent("Turno Antigo");
    expect(pill("Turno")).toHaveTextContent("Turno Antigo (inativo)");
    await userEvent.click(pill("Turno"));
    expect(
      await screen.findByRole("option", {
        name: "Turno Antigo (inativo)",
        selected: true,
      }),
    ).toBeInTheDocument();
  });

  it("turno e item inativos que ninguém escolheu não aparecem nas opções", async () => {
    const { sector } = await seedItems();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id }),
    );

    await renderHistory();
    await userEvent.click(pill("Turno"));
    expect(
      await screen.findByRole("option", { name: "Turno Manhã" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: /Turno Antigo/ }),
    ).not.toBeInTheDocument();
    cleanup();

    await renderHistory();
    await userEvent.click(pill("Item"));
    expect(
      await screen.findByRole("option", { name: "Rede de proteção (rede)" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: /Cinta antiga/ }),
    ).not.toBeInTheDocument();
  });

  it("?item= de outro setor ou inexistente é ignorado antes da consulta: sem filtro, sem contar e sem id na tela", async () => {
    const { sector, other } = await seedItems();
    const alheio = await insertItem(db, {
      sectorId: other.id,
      name: "Item alheio",
      kind: "control",
    });
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id }),
    );

    for (const item of [alheio.id, NIL_ID]) {
      await renderHistory({ item });
      // Sem o filtro a lista tem as duas passagens e as linhas "Sem passagem".
      expect(rows().length).toBeGreaterThan(2);
      expect(pill("Item")).toHaveTextContent("Todos os itens");
      expect(document.body.textContent).not.toContain(item);
      expect(
        screen.getByRole("button", { name: "Filtros" }),
      ).toBeInTheDocument();
      cleanup();
    }
  });

  it("'Todos os setores': sem Turno e Item na barra, e ?item= e ?turno= (qualquer id) são ignorados", async () => {
    const { rede, morning } = await seedItems();
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));

    await renderHistory({
      setor: "todos",
      item: rede.id,
      turno: morning.id,
    });

    expect(
      screen.queryByRole("combobox", { name: "Turno" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("combobox", { name: "Item" }),
    ).not.toBeInTheDocument();
    expect(document.body.textContent).not.toContain(rede.id);
    expect(document.body.textContent).not.toContain(morning.id);
    expect(rows().length).toBeGreaterThan(1);
    // Nem o botão do celular conta o que o servidor ignorou.
    expect(screen.getByRole("button", { name: "Filtros" })).toBeInTheDocument();
  });

  it("admin com setor escolhido: o item vale nesse setor, e no setor sem itens a pílula Item não existe", async () => {
    const { sector, other, rede } = await seedItems();
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));

    await renderHistory({ setor: sector.id, item: rede.id });
    expect(pill("Item")).toHaveTextContent("Rede de proteção (rede)");
    cleanup();

    // O item é do setor antigo: no setor novo ele não existe, o filtro cai e o setor não tem itens.
    await renderHistory({ setor: other.id, item: rede.id });
    expect(
      screen.queryByRole("combobox", { name: "Item" }),
    ).not.toBeInTheDocument();
    expect(pill("Turno")).toBeInTheDocument();
  });

  it("?situacao=entregues lista só o que foi entregue; ?situacao=esperadas, os pares encerrados; as duas voltam do parse", async () => {
    const { sector } = await seedItems();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id }),
    );

    await renderHistory({ situacao: "entregues" });
    const delivered = rows().map((row) => row.textContent ?? "");
    expect(delivered).toHaveLength(2);
    for (const text of delivered) expect(text).not.toContain("Sem passagem");
    expect(pill("Situação")).toHaveTextContent("Entregues");
    cleanup();

    await renderHistory({ situacao: "esperadas" });
    const expected = rows().map((row) => row.textContent ?? "");
    // O Turno Antigo (desativado) fica fora; entram a confirmada de 19/11 e os pares encerrados sem passagem.
    expect(expected.some((text) => text.includes("Turno Antigo"))).toBe(false);
    expect(expected.some((text) => text.includes("Confirmada"))).toBe(true);
    expect(expected.some((text) => text.includes("Sem passagem"))).toBe(true);
    expect(pill("Situação")).toHaveTextContent("Esperadas");
  });

  it("a filtragem de turno e de situação chega às linhas", async () => {
    const { sector, morning, ana } = await seed();
    const night = await insertShift(db, {
      sectorId: sector.id,
      name: "Turno Noite",
      startsAt: "22:00",
      endsAt: "06:00",
      createdAt: LONG_AGO,
    });
    await insertHandover(db, {
      sectorId: sector.id,
      shiftId: night.id,
      operationalDate: "2026-11-20",
      status: "delivered",
      deliveredBy: ana.id,
      deliveredAt: new Date("2026-11-21T09:00:00Z"),
    });
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id }),
    );

    await renderHistory({ turno: morning.id, situacao: "sem-passagem" });

    expect(rows().length).toBeGreaterThan(0);
    for (const row of rows()) {
      expect(row).toHaveTextContent("Turno Manhã");
      expect(row).toHaveTextContent("Sem passagem");
    }
  });

  it("trocar de setor com um turno escolhido mostra os turnos do setor novo com 'Todos os turnos', e a URL não leva o turno antigo", async () => {
    const { sector, other, morning } = await seed();
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));
    const { rerender } = render(
      await HandoverHistory({
        searchParams: Promise.resolve({ setor: sector.id, turno: morning.id }),
      }),
    );
    expect(pill("Turno")).toHaveTextContent("Turno Manhã");

    rerender(
      await HandoverHistory({
        searchParams: Promise.resolve({ setor: other.id }),
      }),
    );

    expect(pill("Turno")).toHaveTextContent("Todos os turnos");
    await userEvent.click(pill("Turno"));
    expect(
      await screen.findByRole("option", { name: "Turno Outro" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "Turno Manhã" }),
    ).not.toBeInTheDocument();
    await userEvent.keyboard("{Escape}");

    // O estado não guarda o turno do setor antigo: a próxima escolha não o leva na URL.
    await userEvent.click(pill("Situação"));
    await userEvent.click(
      await screen.findByRole("option", { name: "Sem passagem" }),
    );
    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith(
      `/passagens?situacao=sem-passagem&setor=${other.id}`,
    );
  });

  it("admin: o seletor leva o query canônico dos filtros, sem o setor, sem a página e sem o que é lixo (P45)", async () => {
    const { sector, other } = await seed();
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));

    await renderHistory({
      setor: sector.id,
      periodo: "30",
      situacao: "aguardando",
      pagina: "2",
      foo: "bar",
    });
    await userEvent.click(
      within(screen.getByRole("radiogroup", { name: "Setor" })).getByRole(
        "radio",
        { name: other.name },
      ),
    );

    expect(chooseSectorAction).toHaveBeenCalledExactlyOnceWith({
      sectorId: other.id,
      path: "/passagens",
      query: "periodo=30&situacao=aguardando",
    });
  });

  it("admin sem filtros: o seletor leva o query vazio", async () => {
    const { sector, other } = await seed();
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));

    await renderHistory({ setor: sector.id });
    await userEvent.click(
      within(screen.getByRole("radiogroup", { name: "Setor" })).getByRole(
        "radio",
        { name: other.name },
      ),
    );

    expect(chooseSectorAction).toHaveBeenCalledExactlyOnceWith({
      sectorId: other.id,
      path: "/passagens",
      query: "",
    });
  });

  it("os setores aparecem na ordem de listActiveSectors (alfabética, a do Início), não na da paleta, e 'Todos os setores' fica por último (PF-D1)", async () => {
    // Em ordem de paleta (lilac, peach, sky, green, pink) a lista seria Beta, Zeta, Meio, Alfa, Gama:
    // dois setores da mesma cor e nomes que não seguem a ordem das cores.
    await insertSector(db, "Zeta", { color: "lilac" });
    await insertSector(db, "Beta", { color: "lilac" });
    await insertSector(db, "Meio", { color: "sky" });
    await insertSector(db, "Alfa", { color: "green" });
    await insertSector(db, "Gama", { color: "pink" });
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));

    await renderHistory();

    const picker = screen.getByRole("radiogroup", { name: "Setor" });
    const names = within(picker)
      .getAllByRole("radio")
      .map((radio) => radio.getAttribute("aria-label") ?? radio.textContent);
    expect(names).toEqual([
      "Alfa",
      "Beta",
      "Gama",
      "Meio",
      "Zeta",
      "Todos os setores",
    ]);
    // A mesma ordem que o Início e os cadastros leem.
    const fromHome = (await listActiveSectors(db)).map((entry) => entry.name);
    expect(names.slice(0, -1)).toEqual(fromHome);
  });

  it("admin sem setor ativo vê o caminho para Setores", async () => {
    await insertSector(db, "Setor Parado", { active: false });
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));

    await renderHistory();

    expect(screen.getByText("Nenhum setor ativo.")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ir para Setores" }),
    ).toHaveAttribute("href", "/admin/setores");
  });

  it("'Limpar filtros' (na barra e no vazio) preserva o setor, usa replace e não é um link", async () => {
    const { sector } = await seed();
    await db.update(shiftTable).set({ active: false });
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));

    await renderHistory({
      setor: sector.id,
      periodo: "30",
      situacao: "corrigida",
    });

    expect(
      screen.getByRole("heading", { name: "Nenhuma passagem neste período." }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Limpar filtros" }),
    ).not.toBeInTheDocument();
    // Um na barra do desktop e um no cartão vazio: os dois levam ao mesmo lugar.
    const buttons = screen.getAllByRole("button", { name: "Limpar filtros" });
    expect(buttons.length).toBeGreaterThanOrEqual(2);
    for (const button of buttons) {
      mocks.replace.mockReset();
      await userEvent.click(button);
      expect(mocks.replace).toHaveBeenCalledExactlyOnceWith(
        `/passagens?setor=${sector.id}`,
      );
    }
  });
});
