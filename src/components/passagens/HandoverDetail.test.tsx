import type { PGlite } from "@electric-sql/pglite";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { db } from "@/db";
import { sector } from "@/db/schema/sectors";
import type { Authz } from "@/features/authz/authz";
import { authzOf } from "../../../test/authz";
import { spDate } from "../../../test/clock";
import { resetDb } from "../../../test/db";
import {
  insertHandover,
  insertHandoverCorrection,
  insertHandoverItem,
  insertItem,
  insertRequest,
  insertSector,
  insertShift,
  insertUser,
} from "../../../test/fixtures";
import { HandoverDetail } from "./HandoverDetail";

const NOT_FOUND = new Error("NEXT_HTTP_ERROR_FALLBACK;404");

const mocks = vi.hoisted(
  (): {
    requireUser: Mock;
    notFound: Mock;
    redirect: Mock;
    client: PGlite | undefined;
  } => ({
    requireUser: vi.fn(),
    notFound: vi.fn(),
    redirect: vi.fn(),
    client: undefined,
  }),
);

vi.mock("@/lib/auth/session", () => ({ requireUser: mocks.requireUser }));
vi.mock("next/navigation", () => ({
  notFound: mocks.notFound,
  redirect: mocks.redirect,
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/db", async () => {
  const { createTestDb } = await import("../../../test/db");
  const { client, db } = await createTestDb();
  mocks.client = client;
  return { db };
});
vi.mock("@/app/(app)/passagens/actions", () => ({
  confirmHandoverAction: vi.fn(),
  saveHandoverFieldAction: vi.fn(),
  deliverHandoverAction: vi.fn(),
  correctHandoverAction: vi.fn(),
}));

type World = Awaited<ReturnType<typeof seed>>;

// Setor ULD com turno Manhã, três itens, Ana (entregou) e Bia (colega).
async function seed() {
  const sector = await insertSector(db, "ULD");
  const shift = await insertShift(db, {
    sectorId: sector.id,
    name: "Manhã",
    startsAt: "06:00",
    endsAt: "14:00",
  });
  const nets = await insertItem(db, {
    sectorId: sector.id,
    name: "Rede de proteção",
    unit: "unidade",
    kind: "control",
  });
  const tape = await insertItem(db, {
    sectorId: sector.id,
    name: "Fita adesiva",
    unit: "rolo",
    kind: "stock",
  });
  const cones = await insertItem(db, {
    sectorId: sector.id,
    name: "Cone",
    unit: "unidade",
    kind: "stock",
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
  const admin = await insertUser(db, {
    role: "admin",
    sectorId: null,
    name: "Admin Teste",
  });
  const actor = (who: { id: string }, name: string): Authz =>
    authzOf({ role: "operator", userId: who.id, sectorId: sector.id, name });
  return {
    sector,
    shift,
    nets,
    tape,
    cones,
    ana,
    bia,
    admin,
    asAna: actor(ana, "Ana Teste"),
    asBia: actor(bia, "Bia Teste"),
    asAdmin: authzOf({ role: "admin", userId: admin.id, name: "Admin Teste" }),
  };
}

async function deliveredHandover(world: World) {
  const created = await insertHandover(db, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    status: "delivered",
    deliveredBy: world.ana.id,
    deliveredAt: spDate("2026-11-20", "14:05"),
    occurrencesText: "Chuva forte no pátio.",
    nextShiftText: "Conferir as redes do galpão 2.",
    shiftNameSnapshot: "Manhã",
  });
  await insertHandoverItem(db, {
    handoverId: created.id,
    itemId: world.nets.id,
    quantity: 3,
    snapshot: true,
  });
  await insertHandoverItem(db, {
    handoverId: created.id,
    itemId: world.tape.id,
    quantity: 1234,
    note: "Pedir mais",
    snapshot: true,
  });
  await insertHandoverItem(db, {
    handoverId: created.id,
    itemId: world.cones.id,
    quantity: 0,
    snapshot: true,
  });
  return created.id;
}

async function confirmedHandover(world: World) {
  const created = await insertHandover(db, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: "2026-11-19",
    status: "confirmed",
    deliveredBy: world.ana.id,
    deliveredAt: spDate("2026-11-19", "14:05"),
    confirmedBy: world.bia.id,
    confirmedAt: spDate("2026-11-19", "14:20"),
    confirmationNote: "Tudo conferido",
    shiftNameSnapshot: "Manhã",
  });
  await insertHandoverItem(db, {
    handoverId: created.id,
    itemId: world.nets.id,
    quantity: 2,
    snapshot: true,
  });
  return created.id;
}

async function renderDetail(id: string, search: Record<string, string> = {}) {
  render(
    <TooltipProvider>
      {await HandoverDetail({ id, searchParams: Promise.resolve(search) })}
    </TooltipProvider>,
  );
}

const headingNames = () =>
  screen.getAllByRole("heading").map((heading) => heading.textContent);

describe("HandoverDetail — rail de entrega", () => {
  it("a entrega é um card de raio 28 com passos em linha do tempo", async () => {
    const world = await seed();
    const id = await deliveredHandover(world);
    mocks.requireUser.mockResolvedValue(world.asBia);

    await renderDetail(id);

    const section = screen
      .getByRole("heading", { name: "Entrega" })
      .closest("section");
    expect(section).toHaveClass("rounded-[28px]", "bg-card", "p-6");
    expect(within(section as HTMLElement).getByRole("list")).toHaveClass(
      "flex-col",
    );
  });
});

describe("HandoverDetail", () => {
  beforeEach(async () => {
    if (mocks.client) await resetDb(mocks.client);
    for (const mock of [mocks.requireUser, mocks.notFound, mocks.redirect]) {
      mock.mockReset();
    }
    mocks.notFound.mockImplementation(() => {
      throw NOT_FOUND;
    });
    mocks.redirect.mockImplementation((url: string) => {
      throw new Error(`NEXT_REDIRECT;${url}`);
    });
  });

  describe("acesso", () => {
    it("sem sessão: requireUser redireciona e nada é lido", async () => {
      const redirectError = new Error("NEXT_REDIRECT;/entrar");
      mocks.requireUser.mockRejectedValue(redirectError);

      await expect(
        HandoverDetail({
          id: "6f1d2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b",
          searchParams: Promise.resolve({}),
        }),
      ).rejects.toBe(redirectError);
    });

    it("id que não é uuid → notFound, sem consultar o banco", async () => {
      const world = await seed();
      mocks.requireUser.mockResolvedValue(world.asBia);

      await expect(
        HandoverDetail({ id: "abc", searchParams: Promise.resolve({}) }),
      ).rejects.toBe(NOT_FOUND);
    });

    it("uuid que não existe → notFound", async () => {
      const world = await seed();
      mocks.requireUser.mockResolvedValue(world.asBia);

      await expect(
        HandoverDetail({
          id: "6f1d2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b",
          searchParams: Promise.resolve({}),
        }),
      ).rejects.toBe(NOT_FOUND);
    });

    it("operador de outro setor → notFound (não revela que existe)", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      const other = await insertSector(db, "Outro setor");
      const stranger = await insertUser(db, {
        role: "operator",
        sectorId: other.id,
      });
      mocks.requireUser.mockResolvedValue(
        authzOf({ role: "operator", userId: stranger.id, sectorId: other.id }),
      );

      await expect(
        HandoverDetail({ id, searchParams: Promise.resolve({}) }),
      ).rejects.toBe(NOT_FOUND);
    });

    it("rascunho: redireciona para a nova passagem daquele turno e dia", async () => {
      const world = await seed();
      const draft = await insertHandover(db, {
        sectorId: world.sector.id,
        shiftId: world.shift.id,
        operationalDate: "2026-11-18",
      });
      mocks.requireUser.mockResolvedValue(world.asAdmin);

      await expect(
        HandoverDetail({
          id: draft.id,
          searchParams: Promise.resolve({}),
        }),
      ).rejects.toThrow(
        `NEXT_REDIRECT;/passagens/nova?turno=${world.shift.id}&data=2026-11-18&setor=${world.sector.id}`,
      );
    });
  });

  describe("resumo na ordem do briefing", () => {
    it("título, subtítulo e as seções na ordem", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      expect(
        screen.getByRole("heading", { level: 1, name: "Passagem de turno" }),
      ).toBeInTheDocument();
      expect(screen.getByText("ULD · Manhã · 20/11/2026")).toBeInTheDocument();
      expect(headingNames()).toEqual([
        "Passagem de turno",
        "Fica para o próximo turno",
        "Solicitações abertas",
        "Controles",
        "Estoque",
        "Ocorrências do turno",
        "Entrega",
      ]);
    });

    it("'Fica para o próximo turno' vem em destaque com o texto", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      const section = screen
        .getByRole("heading", { name: "Fica para o próximo turno" })
        .closest("section");
      expect(section).toHaveClass("bg-highlight", "text-on-pastel");
      expect(
        within(section as HTMLElement).getByText(
          "Conferir as redes do galpão 2.",
        ),
      ).toBeInTheDocument();
    });

    it("itens com valor ou observação aparecem; os zerados ficam recolhidos", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      expect(screen.getByText("Rede de proteção")).toBeInTheDocument();
      expect(screen.getByText("3", { selector: "span" })).toBeInTheDocument();
      expect(screen.getByText("Fita adesiva")).toBeInTheDocument();
      expect(
        screen.getByText("1.234", { selector: "span" }),
      ).toBeInTheDocument();
      expect(screen.getByText("Pedir mais")).toBeInTheDocument();

      const summary = screen.getByText("Demais itens: 0 (1)");
      const details = summary.closest("details");
      expect(details).not.toBeNull();
      expect(details).not.toHaveAttribute("open");
      expect(
        within(details as HTMLElement).getByText("Cone"),
      ).toBeInTheDocument();
    });

    it("item zerado com observação é destacado, não recolhido", async () => {
      const world = await seed();
      const created = await insertHandover(db, {
        sectorId: world.sector.id,
        shiftId: world.shift.id,
        operationalDate: "2026-11-17",
        status: "delivered",
        deliveredBy: world.ana.id,
      });
      await insertHandoverItem(db, {
        handoverId: created.id,
        itemId: world.cones.id,
        quantity: 0,
        note: "Sem cones no pátio",
        snapshot: true,
      });
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(created.id);

      expect(screen.getByText("Cone")).toBeInTheDocument();
      expect(screen.getByText("Sem cones no pátio")).toBeInTheDocument();
      expect(screen.queryByText(/Demais itens/)).not.toBeInTheDocument();
    });

    it("sem nada destacado: avisa e mostra só os zerados recolhidos", async () => {
      const world = await seed();
      const created = await insertHandover(db, {
        sectorId: world.sector.id,
        shiftId: world.shift.id,
        status: "delivered",
        deliveredBy: world.ana.id,
      });
      await insertHandoverItem(db, {
        handoverId: created.id,
        itemId: world.nets.id,
        snapshot: true,
      });
      await insertHandoverItem(db, {
        handoverId: created.id,
        itemId: world.tape.id,
        snapshot: true,
      });
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(created.id);

      expect(
        screen.getByText("Nenhum item com valor ou observação."),
      ).toBeInTheDocument();
      expect(screen.getByText("Demais itens: 0 (2)")).toBeInTheDocument();
      expect(screen.queryByRole("heading", { name: "Controles" })).toBeNull();
    });

    it("textos vazios mostram a frase de vazio", async () => {
      const world = await seed();
      const created = await insertHandover(db, {
        sectorId: world.sector.id,
        shiftId: world.shift.id,
        status: "delivered",
        deliveredBy: world.ana.id,
      });
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(created.id);

      expect(
        screen.getByText("Nada registrado para o próximo turno."),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Nenhuma ocorrência registrada."),
      ).toBeInTheDocument();
    });

    it("a snapshot vence a renomeação posterior do item", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      await mocks.client?.exec(
        "update item set name = 'Rede nova', unit = 'caixa' where name = 'Rede de proteção'",
      );
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      expect(screen.getByText("Rede de proteção")).toBeInTheDocument();
      expect(screen.getByText("3", { selector: "span" })).toBeInTheDocument();
      expect(screen.queryByText("Rede nova")).not.toBeInTheDocument();
    });
  });

  describe("solicitações abertas na entrega", () => {
    const sectionOf = () => {
      const section = screen
        .getByRole("heading", { level: 2, name: "Solicitações abertas" })
        .closest("section");
      if (!section) throw new Error("seção não encontrada");
      return section;
    };

    it("fica logo depois de 'Fica para o próximo turno' e antes dos controles", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      expect(headingNames()).toEqual([
        "Passagem de turno",
        "Fica para o próximo turno",
        "Solicitações abertas",
        "Controles",
        "Estoque",
        "Ocorrências do turno",
        "Entrega",
      ]);
      expect(
        screen.getByText("Como estavam na entrega, em 20/11/2026 às 14:05."),
      ).toBeInTheDocument();
    });

    it("sem solicitações: 'Nenhuma solicitação aberta na entrega.' e o link para todas", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      expect(
        within(sectionOf()).getByText("Nenhuma solicitação aberta na entrega."),
      ).toBeInTheDocument();
      expect(
        within(sectionOf()).getByRole("link", {
          name: "Ver todas as solicitações",
        }),
      ).toHaveAttribute("href", "/solicitacoes");
    });

    it("mostra o status do instante da entrega e 'Agora: …' quando mudou depois", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      await insertRequest(db, {
        sectorId: world.sector.id,
        createdBy: world.ana.id,
        description: "Mudou depois da entrega",
        status: "in_transit",
        createdAt: spDate("2026-11-20", "12:00"),
        statusChangedAt: spDate("2026-11-20", "14:30"),
      });
      await insertRequest(db, {
        sectorId: world.sector.id,
        createdBy: world.ana.id,
        description: "Não mudou",
        status: "in_transit",
        createdAt: spDate("2026-11-19", "12:00"),
        statusChangedAt: spDate("2026-11-20", "10:00"),
      });
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      const items = within(sectionOf()).getAllByRole("listitem");
      expect(items).toHaveLength(2);
      // A mais antiga no status daquele instante vem primeiro: "Não mudou" (10:00).
      expect(items[0]).toHaveTextContent("Não mudou");
      expect(items[0]).toHaveTextContent("Em separação / Trânsito");
      expect(items[0]).not.toHaveTextContent("Agora:");
      expect(items[1]).toHaveTextContent("Mudou depois da entrega");
      expect(items[1]).toHaveTextContent("Solicitada");
      expect(items[1]).toHaveTextContent("Agora: Em separação / Trânsito");
    });

    it("não lista a que já estava fechada na entrega, a criada depois nem a de outro setor", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      const carga = await insertSector(db, "Carga");
      await insertRequest(db, {
        sectorId: world.sector.id,
        createdBy: world.ana.id,
        description: "Entregue antes",
        status: "delivered",
        createdAt: spDate("2026-11-20", "09:00"),
        statusChangedAt: spDate("2026-11-20", "13:00"),
      });
      await insertRequest(db, {
        sectorId: world.sector.id,
        createdBy: world.ana.id,
        description: "Cancelada antes",
        status: "cancelled",
        createdAt: spDate("2026-11-20", "09:00"),
        statusChangedAt: spDate("2026-11-20", "13:00"),
      });
      await insertRequest(db, {
        sectorId: world.sector.id,
        createdBy: world.ana.id,
        description: "Criada depois",
        createdAt: spDate("2026-11-20", "15:00"),
      });
      await insertRequest(db, {
        sectorId: carga.id,
        createdBy: world.ana.id,
        description: "De outro setor",
        createdAt: spDate("2026-11-20", "12:00"),
      });
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      expect(
        within(sectionOf()).getByText("Nenhuma solicitação aberta na entrega."),
      ).toBeInTheDocument();
    });

    it("parada na entrega e entregue depois: o selo é o do instante da entrega e vem 'Agora: Entregue'", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      await insertRequest(db, {
        sectorId: world.sector.id,
        createdBy: world.ana.id,
        description: "Parada na entrega",
        status: "delivered",
        createdAt: spDate("2026-11-16", "10:00"),
        statusChangedAt: spDate("2026-11-21", "09:00"),
      });
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      const [item] = within(sectionOf()).getAllByRole("listitem");
      expect(item).toHaveTextContent("Parada na entrega");
      expect(item).toHaveTextContent("Solicitada");
      expect(item).toHaveTextContent("Parada há 4 dias");
      expect(item).toHaveTextContent("Agora: Entregue");
    });

    it("com 21 abertas na entrega mostra 20 e 'Mostrando 20 de 21.'", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      for (let index = 0; index < 21; index += 1) {
        await insertRequest(db, {
          sectorId: world.sector.id,
          createdBy: world.ana.id,
          description: `Pedido ${index}`,
          createdAt: spDate("2026-11-20", "09:00"),
        });
      }
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      expect(within(sectionOf()).getAllByRole("listitem")).toHaveLength(20);
      expect(screen.getByText("Mostrando 20 de 21.")).toBeInTheDocument();
    });

    it("passagem confirmada mostra a seção com as abertas da entrega dela", async () => {
      const world = await seed();
      const id = await confirmedHandover(world);
      await insertRequest(db, {
        sectorId: world.sector.id,
        createdBy: world.ana.id,
        description: "Aberta na véspera",
        createdAt: spDate("2026-11-19", "09:00"),
      });
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      expect(
        screen.getByText("Como estavam na entrega, em 19/11/2026 às 14:05."),
      ).toBeInTheDocument();
      const items = within(sectionOf()).getAllByRole("listitem");
      expect(items).toHaveLength(1);
      expect(items[0]).toHaveTextContent("Aberta na véspera");
    });

    it("admin: 'Ver todas as solicitações' leva o setor da passagem", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asAdmin);

      await renderDetail(id);

      expect(
        within(sectionOf()).getByRole("link", {
          name: "Ver todas as solicitações",
        }),
      ).toHaveAttribute("href", `/solicitacoes?setor=${world.sector.id}`);
    });

    it("setor inativo continua legível: a seção aparece", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      await insertRequest(db, {
        sectorId: world.sector.id,
        createdBy: world.ana.id,
        description: "Pedido antigo",
        createdAt: spDate("2026-11-20", "09:00"),
      });
      await db
        .update(sector)
        .set({ active: false })
        .where(eq(sector.id, world.sector.id));
      mocks.requireUser.mockResolvedValue(world.asAdmin);

      await renderDetail(id);

      expect(within(sectionOf()).getAllByRole("listitem")).toHaveLength(1);
    });
  });

  describe("entrega e recebimento", () => {
    it("entregue: 'Entregue por {nome} em {data} às {hora}.' e selo Aguardando", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      expect(
        screen.getByText("Entregue por Ana Teste em 20/11/2026 às 14:05."),
      ).toBeInTheDocument();
      expect(screen.getByText("Aguardando recebimento")).toBeInTheDocument();
      expect(screen.queryByText(/Recebido por/)).not.toBeInTheDocument();
    });

    it("outra pessoa do setor vê o formulário de confirmar recebimento", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      expect(
        screen.getByRole("button", { name: "Confirmar recebimento" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("textbox", {
          name: "Observação do recebimento (opcional)",
        }),
      ).toBeInTheDocument();
    });

    it("quem entregou não vê o botão e lê o aviso", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asAna);

      await renderDetail(id);

      expect(
        screen.queryByRole("button", { name: "Confirmar recebimento" }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByText(
          "Você entregou este turno. Outra pessoa do setor confirma o recebimento.",
        ),
      ).toBeInTheDocument();
    });

    it("admin que não entregou também confirma", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asAdmin);

      await renderDetail(id);

      expect(
        screen.getByRole("button", { name: "Confirmar recebimento" }),
      ).toBeInTheDocument();
    });

    it("confirmada: mostra quem recebeu e a observação, sem botão de confirmar", async () => {
      const world = await seed();
      const id = await confirmedHandover(world);
      mocks.requireUser.mockResolvedValue(world.asAdmin);

      await renderDetail(id);

      expect(
        screen.getByText("Entregue por Ana Teste em 19/11/2026 às 14:05."),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Recebido por Bia Teste em 19/11/2026 às 14:20."),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Observação do recebimento: Tudo conferido"),
      ).toBeInTheDocument();
      expect(screen.getByText("Confirmada por Bia Teste")).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Confirmar recebimento" }),
      ).not.toBeInTheDocument();
    });

    it("confirmada sem observação não escreve a linha da observação", async () => {
      const world = await seed();
      const created = await insertHandover(db, {
        sectorId: world.sector.id,
        shiftId: world.shift.id,
        status: "confirmed",
        deliveredBy: world.ana.id,
        confirmedBy: world.bia.id,
      });
      mocks.requireUser.mockResolvedValue(world.asAna);

      await renderDetail(created.id);

      expect(
        screen.queryByText(/Observação do recebimento:/),
      ).not.toBeInTheDocument();
    });

    it("entregue que não é a mais recente do setor aparece como Não confirmada", async () => {
      const world = await seed();
      const old = await deliveredHandover(world);
      await insertHandover(db, {
        sectorId: world.sector.id,
        shiftId: world.shift.id,
        operationalDate: "2026-11-21",
        status: "delivered",
        deliveredBy: world.ana.id,
        deliveredAt: spDate("2026-11-21", "14:05"),
      });
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(old);

      expect(screen.getByText("Não confirmada")).toBeInTheDocument();
      expect(
        screen.queryByText("Aguardando recebimento"),
      ).not.toBeInTheDocument();
    });
  });

  describe("selo Corrigida, correções e links", () => {
    it("sem correção não há selo nem seção Correções", async () => {
      const world = await seed();
      const id = await confirmedHandover(world);
      mocks.requireUser.mockResolvedValue(world.asAdmin);

      await renderDetail(id);

      expect(screen.queryByText("Corrigida")).not.toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { name: "Correções" }),
      ).not.toBeInTheDocument();
    });

    it("com correções: selo Corrigida e linha do tempo em ordem", async () => {
      const world = await seed();
      const id = await confirmedHandover(world);
      await insertHandoverCorrection(db, {
        handoverId: id,
        field: "item_quantity",
        itemId: world.nets.id,
        oldValue: "1",
        newValue: "2",
        reason: "Contagem errada",
        correctedBy: world.admin.id,
        correctedAt: spDate("2026-11-20", "08:00"),
      });
      await insertHandoverCorrection(db, {
        handoverId: id,
        field: "occurrences_text",
        oldValue: "",
        newValue: "Chuva",
        reason: "Esqueceram de anotar",
        correctedBy: world.admin.id,
        correctedAt: spDate("2026-11-20", "09:00"),
      });
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      expect(screen.getByText("Corrigida")).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { name: "Correções" }),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Rede de proteção: quantidade"),
      ).toBeInTheDocument();
      const corrections = within(
        screen
          .getByRole("heading", { name: "Correções" })
          .closest("section") as HTMLElement,
      );
      expect(corrections.getByText("1").tagName).toBe("DEL");
      expect(corrections.getByText("2").tagName).toBe("INS");
      expect(corrections.getByText("(vazio)").tagName).toBe("DEL");
      expect(corrections.getByText("Chuva").tagName).toBe("INS");
      expect(screen.getByText("Motivo: Contagem errada")).toBeInTheDocument();
      expect(
        screen.getAllByText("Admin Teste · 20/11/2026, 08:00"),
      ).toHaveLength(1);
      const reasons = screen
        .getAllByText(/^Motivo: /)
        .map((node) => node.textContent);
      expect(reasons).toEqual([
        "Motivo: Contagem errada",
        "Motivo: Esqueceram de anotar",
      ]);
    });

    it("quem entregou vê o link Corrigir na entregue", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);

      mocks.requireUser.mockResolvedValue(world.asAna);
      await renderDetail(id);
      expect(screen.getByRole("link", { name: "Corrigir" })).toHaveAttribute(
        "href",
        `/passagens/${id}?editar=1`,
      );
    });

    it("outro operador não vê Corrigir na entregue", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      expect(
        screen.queryByRole("link", { name: /^Corrigir/ }),
      ).not.toBeInTheDocument();
    });

    it("operador não vê link de correção na confirmada", async () => {
      const world = await seed();
      const id = await confirmedHandover(world);

      mocks.requireUser.mockResolvedValue(world.asBia);
      await renderDetail(id);
      expect(
        screen.queryByRole("link", { name: /^Corrigir/ }),
      ).not.toBeInTheDocument();
    });

    it("admin: link 'Corrigir com motivo' aponta para ?editar=1", async () => {
      const world = await seed();
      const id = await confirmedHandover(world);
      mocks.requireUser.mockResolvedValue(world.asAdmin);

      await renderDetail(id);

      expect(
        screen.getByRole("link", { name: "Corrigir com motivo" }),
      ).toHaveAttribute("href", `/passagens/${id}?editar=1`);
    });

    it("sempre oferece 'Ver todas as passagens'", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      expect(
        screen.getByRole("link", { name: "Ver todas as passagens" }),
      ).toHaveAttribute("href", "/passagens");
    });
  });

  describe("setor inativo: só leitura (P37)", () => {
    const NOTICE = "Setor inativo: só leitura.";

    async function deactivate(world: World) {
      await db
        .update(sector)
        .set({ active: false })
        .where(eq(sector.id, world.sector.id));
    }

    function expectReadOnly() {
      expect(screen.getByRole("alert")).toHaveTextContent(NOTICE);
      expect(
        screen.getByText("Peça a um administrador para reativá-lo."),
      ).toBeInTheDocument();
      for (const name of [
        "Confirmar recebimento",
        "Corrigir",
        "Corrigir com motivo",
      ]) {
        expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
        expect(screen.queryByRole("link", { name })).not.toBeInTheDocument();
      }
      expect(
        screen.queryByRole("textbox", {
          name: "Observação do recebimento (opcional)",
        }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByText(/Você entregou este turno/),
      ).not.toBeInTheDocument();
    }

    it("entregue, operador que não entregou: aviso e sem Confirmar recebimento", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      await deactivate(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      expectReadOnly();
    });

    it("entregue, quem entregou: aviso, sem Corrigir e sem a frase 'Você entregou este turno…'", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      await deactivate(world);
      mocks.requireUser.mockResolvedValue(world.asAna);

      await renderDetail(id);

      expectReadOnly();
    });

    it("entregue, admin: aviso, sem Confirmar recebimento e sem Corrigir", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      await deactivate(world);
      mocks.requireUser.mockResolvedValue(world.asAdmin);

      await renderDetail(id);

      expectReadOnly();
    });

    it("confirmada, admin: aviso e sem 'Corrigir com motivo'", async () => {
      const world = await seed();
      const id = await confirmedHandover(world);
      await deactivate(world);
      mocks.requireUser.mockResolvedValue(world.asAdmin);

      await renderDetail(id);

      expectReadOnly();
    });

    it("o resumo continua legível, e o aviso vem logo depois do cabeçalho", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      await deactivate(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      expect(
        screen.getByText("Conferir as redes do galpão 2."),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Entregue por Ana Teste em 20/11/2026 às 14:05."),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Ver todas as passagens" }),
      ).toBeInTheDocument();
      const alert = screen.getByRole("alert");
      const nextShift = screen.getByRole("heading", {
        name: "Fica para o próximo turno",
      });
      expect(
        alert.compareDocumentPosition(nextShift) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("setor ativo: sem aviso e com as ações de sempre", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      expect(screen.queryByText(NOTICE)).not.toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Confirmar recebimento" }),
      ).toBeInTheDocument();
    });
  });

  describe("cartão do setor, aviso e seções em cartão (Task 15)", () => {
    const cardOf = () => {
      const found = screen
        .getByText("ULD")
        .closest<HTMLElement>('[data-slot="card"]');
      if (!found) throw new Error("sem cartão do setor");
      return found;
    };

    it("o cartão do setor traz setor, turno, horário atual, data e o bloco de status", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      const card = within(cardOf());
      expect(card.getByText("Manhã")).toBeInTheDocument();
      expect(card.getByText("06:00–14:00")).toBeInTheDocument();
      expect(card.getByText("20/11/2026")).toBeInTheDocument();
      expect(card.getByText("Aguardando recebimento")).toHaveClass(
        "bg-on-pastel/10",
      );
    });

    it("confirmada e corrigida: 'Confirmada por {nome}' e o selo Corrigida dentro do cartão", async () => {
      const world = await seed();
      const id = await confirmedHandover(world);
      await insertHandoverCorrection(db, {
        handoverId: id,
        field: "item_quantity",
        itemId: world.nets.id,
        oldValue: "1",
        newValue: "2",
        reason: "Contagem refeita com a doca",
        correctedBy: world.admin.id,
        correctedAt: spDate("2026-11-20", "08:00"),
      });
      mocks.requireUser.mockResolvedValue(world.asAdmin);

      await renderDetail(id);

      const card = within(cardOf());
      expect(card.getByText(/^Confirmada por /)).toHaveClass(
        "bg-on-pastel-success-soft",
      );
      expect(card.getByText("Corrigida")).toBeInTheDocument();
    });

    it("não confirmada: o bloco de aviso fixo, dentro do cartão", async () => {
      const world = await seed();
      const old = await deliveredHandover(world);
      await insertHandover(db, {
        sectorId: world.sector.id,
        shiftId: world.shift.id,
        operationalDate: "2026-11-21",
        status: "delivered",
        deliveredBy: world.ana.id,
        deliveredAt: spDate("2026-11-21", "14:05"),
      });
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(old);

      expect(within(cardOf()).getByText("Não confirmada")).toHaveClass(
        "bg-on-pastel-warning-soft",
        "text-on-pastel-warning",
      );
    });

    it("setor inativo: o aviso é um cartão logo abaixo do cartão do setor", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      await db
        .update(sector)
        .set({ active: false })
        .where(eq(sector.id, world.sector.id));
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      expect(cardOf().nextElementSibling).toBe(screen.getByRole("alert"));
    });

    it("o rail 'Entrega' fica no slot do rail, depois da coluna principal; as seções, fora dele", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      const rail = document.querySelector<HTMLElement>('[data-slot="rail"]');
      if (!rail) throw new Error("sem rail");
      expect(
        within(rail).getByRole("heading", { name: "Entrega" }),
      ).toBeInTheDocument();
      expect(
        within(rail).queryByRole("heading", { name: "Controles" }),
      ).not.toBeInTheDocument();
      expect(
        within(rail).queryByRole("heading", {
          name: "Fica para o próximo turno",
        }),
      ).not.toBeInTheDocument();
      const occurrences = screen.getByRole("heading", {
        name: "Ocorrências do turno",
      });
      expect(
        occurrences.compareDocumentPosition(rail) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("'Fica para o próximo turno': o texto vai num bloco de raio 22, com as quebras de linha", async () => {
      const world = await seed();
      const created = await insertHandover(db, {
        sectorId: world.sector.id,
        shiftId: world.shift.id,
        status: "delivered",
        deliveredBy: world.ana.id,
        nextShiftText:
          "Conferir as capas da posição 6.\nRepor stretch no box 2.",
      });
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(created.id);

      const block = screen.getByText(/Conferir as capas da posição 6\./);
      expect(block).toHaveClass(
        "rounded-[22px]",
        "bg-on-pastel-soft",
        "whitespace-pre-wrap",
        "leading-[1.55]",
      );
      expect(block.textContent).toBe(
        "Conferir as capas da posição 6.\nRepor stretch no box 2.",
      );
    });

    it("próximo turno vazio: a frase de vazio na tinta suave do amarelo, sem pre-wrap", async () => {
      const world = await seed();
      const created = await insertHandover(db, {
        sectorId: world.sector.id,
        shiftId: world.shift.id,
        status: "delivered",
        deliveredBy: world.ana.id,
      });
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(created.id);

      const empty = screen.getByText("Nada registrado para o próximo turno.");
      expect(empty).toHaveClass("text-on-highlight-soft", "bg-on-pastel-soft");
      expect(empty).not.toHaveClass("whitespace-pre-wrap");
    });

    it("ocorrências: cartão de raio 32 com o texto em pre-wrap; vazio em muted-foreground", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      const section = screen
        .getByRole("heading", { name: "Ocorrências do turno" })
        .closest("section");
      expect(section).toHaveClass("rounded-[32px]", "bg-card");
      expect(
        within(section as HTMLElement).getByText("Chuva forte no pátio."),
      ).toHaveClass("whitespace-pre-wrap");
    });

    it("sem nada registrado: 'Nenhuma ocorrência registrada.' em muted-foreground", async () => {
      const world = await seed();
      const created = await insertHandover(db, {
        sectorId: world.sector.id,
        shiftId: world.shift.id,
        status: "delivered",
        deliveredBy: world.ana.id,
      });
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(created.id);

      expect(screen.getByText("Nenhuma ocorrência registrada.")).toHaveClass(
        "text-muted-foreground",
      );
    });

    it("os itens zerados ficam num acordeão que abre ao clicar no rótulo", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      const details = screen
        .getByText("Demais itens: 0 (1)")
        .closest("details") as HTMLDetailsElement;
      expect(details).toHaveClass("rounded-[24px]", "bg-card");
      fireEvent.click(screen.getByText("Demais itens: 0 (1)"));
      expect(details).toHaveAttribute("open");
    });

    it("sem destaque: a frase solta vem com 4px de respiro e o acordeão continua", async () => {
      const world = await seed();
      const created = await insertHandover(db, {
        sectorId: world.sector.id,
        shiftId: world.shift.id,
        status: "delivered",
        deliveredBy: world.ana.id,
      });
      await insertHandoverItem(db, {
        handoverId: created.id,
        itemId: world.nets.id,
        snapshot: true,
      });
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(created.id);

      expect(
        screen.getByText("Nenhum item com valor ou observação."),
      ).toHaveClass("px-1", "text-muted-foreground");
      expect(screen.getByText("Demais itens: 0 (1)")).toBeInTheDocument();
    });

    it("operador de outro setor continua sem ver nada (404)", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      const other = await insertSector(db, "Rampa");
      const stranger = await insertUser(db, {
        role: "operator",
        sectorId: other.id,
        name: "Diego Teste",
      });
      mocks.requireUser.mockResolvedValue(
        authzOf({ role: "operator", userId: stranger.id, sectorId: other.id }),
      );

      await expect(
        HandoverDetail({ id, searchParams: Promise.resolve({}) }),
      ).rejects.toBe(NOT_FOUND);
    });
  });

  describe("rail 'Entrega' e correções (Task 16)", () => {
    const railOf = () => {
      const found = document.querySelector<HTMLElement>('[data-slot="rail"]');
      if (!found) throw new Error("sem rail");
      return found;
    };
    const avatarSources = (root: ParentNode) =>
      Array.from(
        root.querySelectorAll<HTMLImageElement>(
          '[data-slot="user-avatar"] img',
        ),
      ).map((img) => img.getAttribute("src"));

    it("entregue: o avatar de quem entregou vem da rota, e o recebimento espera no tile tracejado", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      expect(avatarSources(railOf())).toEqual([
        `/api/avatar/v2/${world.ana.id}`,
      ]);
      expect(
        within(railOf()).getByText("Aguardando recebimento."),
      ).toBeInTheDocument();
      expect(screen.queryByText(/Recebido por/)).not.toBeInTheDocument();
    });

    it("confirmada: os dois avatares, quem entregou e depois quem recebeu, e a observação no bloco", async () => {
      const world = await seed();
      const id = await confirmedHandover(world);
      mocks.requireUser.mockResolvedValue(world.asAdmin);

      await renderDetail(id);

      expect(avatarSources(railOf())).toEqual([
        `/api/avatar/v2/${world.ana.id}`,
        `/api/avatar/v2/${world.bia.id}`,
      ]);
      expect(
        within(railOf()).getByText("Observação do recebimento: Tudo conferido"),
      ).toHaveClass("rounded-[16px]", "bg-accent");
    });

    it("as correções vão num cartão de raio 32 e cada uma traz o avatar de quem corrigiu", async () => {
      const world = await seed();
      const id = await confirmedHandover(world);
      await insertHandoverCorrection(db, {
        handoverId: id,
        field: "item_quantity",
        itemId: world.nets.id,
        oldValue: "1",
        newValue: "2",
        reason: "Contagem refeita com a doca",
        correctedBy: world.admin.id,
        correctedAt: spDate("2026-11-20", "08:00"),
      });
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      const section = screen
        .getByRole("heading", { name: "Correções" })
        .closest("section") as HTMLElement;
      expect(section).toHaveClass("rounded-[32px]", "bg-card");
      expect(avatarSources(section)).toEqual([
        `/api/avatar/v2/${world.admin.id}`,
      ]);
      expect(within(section).getByText("1")).toHaveClass("line-through");
      expect(within(section).getByText("2")).toBeInTheDocument();
      expect(avatarSources(railOf())).not.toContain(
        `/api/avatar/v2/${world.admin.id}`,
      );
    });

    it("quem entregou lê o aviso em bloco info, e o rail não tem o formulário de confirmar", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asAna);

      await renderDetail(id);

      expect(
        within(railOf()).getByText(
          "Você entregou este turno. Outra pessoa do setor confirma o recebimento.",
        ),
      ).toHaveClass("rounded-[16px]", "bg-info", "text-info-foreground");
      expect(within(railOf()).queryByRole("textbox")).not.toBeInTheDocument();
    });

    it("o formulário de confirmar fica dentro do rail, depois da linha do tempo", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      const field = within(railOf()).getByRole("textbox", {
        name: "Observação do recebimento (opcional)",
      });
      const timeline = within(railOf()).getByRole("list");
      expect(
        timeline.compareDocumentPosition(field) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("as ações são pílulas de 44 no rail e 'Ver todas as passagens' é o texto de baixo", async () => {
      const world = await seed();
      const id = await confirmedHandover(world);
      mocks.requireUser.mockResolvedValue(world.asAdmin);

      await renderDetail(id);

      const correct = within(railOf()).getByRole("link", {
        name: "Corrigir com motivo",
      });
      expect(correct).toHaveClass("h-11", "rounded-full", "bg-accent");
      expect(correct).toHaveAttribute("href", `/passagens/${id}?editar=1`);
      const all = within(railOf()).getByRole("link", {
        name: "Ver todas as passagens",
      });
      expect(all).toHaveClass("h-11", "text-muted-foreground");
      expect(all).not.toHaveClass("bg-accent");
      expect(
        correct.compareDocumentPosition(all) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("entregue, quem entregou: 'Corrigir' é uma pílula do rail; operador de outro turno não a vê", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);

      mocks.requireUser.mockResolvedValue(world.asAna);
      await renderDetail(id);
      expect(
        within(railOf()).getByRole("link", { name: "Corrigir" }),
      ).toHaveClass("bg-accent");
    });

    it("setor inativo: o rail só tem a linha do tempo e 'Ver todas as passagens' (nada de escrita)", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      await db
        .update(sector)
        .set({ active: false })
        .where(eq(sector.id, world.sector.id));
      mocks.requireUser.mockResolvedValue(world.asAdmin);

      await renderDetail(id);

      const links = within(railOf())
        .getAllByRole("link")
        .map((link) => link.textContent);
      expect(links).toEqual(["Ver todas as passagens"]);
      expect(within(railOf()).queryByRole("textbox")).not.toBeInTheDocument();
      expect(within(railOf()).queryByRole("button")).not.toBeInTheDocument();
      expect(
        within(railOf()).getByText("Aguardando recebimento."),
      ).toBeInTheDocument();
    });
  });
});
