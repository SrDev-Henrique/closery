import type { PGlite } from "@electric-sql/pglite";
import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { authzOf } from "../../../test/authz";
import { spDate } from "../../../test/clock";
import { resetDb } from "../../../test/db";
import {
  insertDestination,
  insertRequest,
  insertRequestComment,
  insertSector,
  insertUser,
} from "../../../test/fixtures";
import { RequestDetail } from "./RequestDetail";
import { RequestSheet } from "./RequestSheet";

const mocks = vi.hoisted(
  (): {
    requireUser: ReturnType<typeof vi.fn>;
    client: PGlite | undefined;
  } => ({ requireUser: vi.fn(), client: undefined }),
);

vi.mock("@/lib/auth/session", () => ({ requireUser: mocks.requireUser }));
vi.mock("@/db", async () => {
  const { createTestDb } = await import("../../../test/db");
  const { client, db } = await createTestDb();
  mocks.client = client;
  return { db };
});
vi.mock("@/app/(app)/solicitacoes/actions", () => ({
  moveRequestAction: vi.fn(),
  cancelRequestAction: vi.fn(),
  addCommentAction: vi.fn(),
  deleteCommentAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), back: vi.fn() }),
  useParams: () => ({ id: "preview" }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

// 23/11/2026 14:30 em São Paulo. Só o Date é falso: o PGlite continua real.
const NOW = spDate("2026-11-23", "14:30");
const DAY = 86_400_000;

async function seed() {
  const sector = await insertSector(db, "Setor Teste");
  const other = await insertSector(db, "Setor Outro");
  const ana = await insertUser(db, {
    role: "operator",
    sectorId: sector.id,
    name: "Ana Teste",
  });
  const cris = await insertUser(db, {
    role: "operator",
    sectorId: other.id,
    name: "Carla Teste",
  });
  const doca = await insertDestination(db, { name: "Doca 3" });
  return { sector, other, ana, cris, doca };
}

function as(role: "operator" | "admin", sectorId: string, userId: string) {
  mocks.requireUser.mockResolvedValue(
    role === "admin"
      ? authzOf({ role: "admin", userId, name: "Ana Teste" })
      : authzOf({ role: "operator", sectorId, userId, name: "Ana Teste" }),
  );
}

// O detalhe dentro do painel de verdade: é ele que tem a barra (o lugar dos selos) e o corpo.
async function preview(id: string, commentsLimit = 50) {
  render(
    <RequestSheet>
      {await RequestDetail({ id, variant: "sheet", commentsLimit })}
    </RequestSheet>,
  );
}

function slot(name: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(`[data-slot="${name}"]`);
  if (!found) throw new Error(`${name} ausente`);
  return found;
}

describe("RequestDetail variant=sheet (o preview)", () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    if (mocks.client) await resetDb(mocks.client);
    mocks.requireUser.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("o selo do status mora na barra, antes do Fechar, e não no corpo; é o xl de 28 com o padding do preview", async () => {
    const { sector, ana, doca } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      destinationId: doca.id,
    });
    as("operator", sector.id, ana.id);

    await preview(created.id);

    const bar = slot("request-sheet-status");
    const selo = within(bar).getByText("Solicitada");
    expect(selo).toHaveClass("h-7", "pl-[9px]", "pr-3");
    expect(
      within(slot("request-sheet-body")).queryByText("Solicitada"),
    ).toBeNull();
    expect(
      bar.compareDocumentPosition(
        screen.getByRole("button", { name: "Fechar" }),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).not.toBe(0);
  });

  it("parada: o selo de parada também vai para a barra, com o mesmo formato", async () => {
    const { sector, ana } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      createdAt: new Date(NOW.getTime() - 5 * DAY),
    });
    as("operator", sector.id, ana.id);

    await preview(created.id);

    const stale = within(slot("request-sheet-status")).getByText(
      "Parada há 5 dias",
    );
    expect(stale).toHaveClass("h-7", "pl-[9px]", "pr-3");
    expect(
      within(slot("request-sheet-body")).queryByText("Parada há 5 dias"),
    ).toBeNull();
  });

  it("o título é o do preview (Satoshi 900, 30, -0.03em) e o texto longo não estoura: 500 sem espaço na descrição e 80 no destino 'Outro'", async () => {
    const { sector, ana } = await seed();
    const longDestination = "H".repeat(80);
    const longDescription = "x".repeat(500);
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      destinationOther: longDestination,
      description: longDescription,
    });
    as("operator", sector.id, ana.id);

    await preview(created.id);

    const title = screen.getByRole("heading", {
      name: `Solicitação para ${longDestination}`,
    });
    expect(title).toHaveClass(
      "text-[30px]",
      "font-black",
      "leading-[1.05]",
      "tracking-[-0.03em]",
      "break-words",
    );
    const description = screen.getByText(longDescription);
    expect(description).toHaveClass(
      "text-[16px]",
      "leading-[1.5]",
      "whitespace-pre-wrap",
      "break-words",
    );
  });

  it("a descrição respeita a quebra de linha da pessoa", async () => {
    const { sector, ana } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Rolos para a doca\nurgente",
    });
    as("operator", sector.id, ana.id);

    await preview(created.id);

    const description = screen.getByText(/Rolos para a doca/);
    expect(description).toHaveClass("whitespace-pre-wrap");
    expect(description.textContent).toBe("Rolos para a doca\nurgente");
  });

  it("'Abrir página completa' é um <a> accent de 40 (44 abaixo de 860) para a página", async () => {
    const { sector, ana } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
    });
    as("operator", sector.id, ana.id);

    await preview(created.id);

    const open = screen.getByRole("link", { name: "Abrir página completa" });
    expect(open).toHaveAttribute("href", `/solicitacoes/${created.id}`);
    expect(open.tagName).toBe("A");
    expect(open).toHaveClass(
      "bg-accent",
      "h-10",
      "max-md:h-11",
      "rounded-full",
    );
    expect(
      screen.queryByRole("link", { name: "Ver todas as solicitações" }),
    ).toBeNull();
  });

  it("as seções vêm na ordem do preview: Itens, Mudar status, Linha do tempo, Comentários, todas h3", async () => {
    const { sector, ana } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
    });
    as("operator", sector.id, ana.id);

    await preview(created.id);

    const names = screen
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent);
    const wanted = ["Itens", "Mudar status", "Linha do tempo", "Comentários"];
    const positions = wanted.map((name) => names.indexOf(name));
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    // O único h2 é o título do painel (o SheetTitle); as seções são h3.
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual(["Solicitação para Destino Teste"]);
  });

  it("o admin vê a linha Setor; o operador não", async () => {
    const { sector, ana } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
    });

    as("admin", sector.id, "admin-1");
    await preview(created.id);
    expect(
      within(slot("request-sheet-body")).getByText("Setor Teste"),
    ).toBeInTheDocument();
  });

  it("o operador não vê a linha Setor", async () => {
    const { sector, ana } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
    });
    as("operator", sector.id, ana.id);

    await preview(created.id);

    expect(
      within(slot("request-sheet-body")).queryByText("Setor Teste"),
    ).toBeNull();
  });

  it("com mais comentários que a janela, 'Ver comentários anteriores' sai do painel para a página, na âncora dos comentários", async () => {
    const { sector, ana } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
    });
    for (let index = 0; index < 51; index += 1) {
      await insertRequestComment(db, {
        requestId: created.id,
        authorId: ana.id,
        body: `Comentário ${String(index).padStart(2, "0")}`,
        createdAt: new Date(NOW.getTime() - (60 - index) * 60_000),
      });
    }
    as("operator", sector.id, ana.id);

    await preview(created.id);

    const earlier = screen.getByRole("link", {
      name: "Ver comentários anteriores",
    });
    expect(earlier.tagName).toBe("A");
    expect(earlier).toHaveAttribute(
      "href",
      `/solicitacoes/${created.id}?comentarios=100#comentarios`,
    );
    expect(screen.queryByText("Comentário 00")).toBeNull();
    expect(screen.getByText("Comentário 01")).toBeInTheDocument();
  });

  it("setor inativo: o aviso fica, sem Mudar status, sem compositor e sem Apagar", async () => {
    const sector = await insertSector(db, "Setor Parado", { active: false });
    const ana = await insertUser(db, {
      role: "operator",
      sectorId: sector.id,
      name: "Ana Teste",
    });
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
    });
    await insertRequestComment(db, {
      requestId: created.id,
      authorId: ana.id,
      body: "meu comentário",
    });
    as("operator", sector.id, ana.id);

    await preview(created.id);

    expect(screen.getByText("Setor inativo: só leitura.")).toBeInTheDocument();
    expect(screen.queryByText("Mudar status")).toBeNull();
    expect(screen.queryByLabelText("Novo comentário")).toBeNull();
    expect(screen.queryByRole("button", { name: /Apagar/ })).toBeNull();
    expect(screen.getByText("meu comentário")).toBeInTheDocument();
  });

  it("solicitação de outro setor: o estado 'não encontrada' fica dentro do painel, com a barra e o Fechar, e a barra sem selos", async () => {
    const { sector, other, ana, cris } = await seed();
    const foreign = await insertRequest(db, {
      sectorId: other.id,
      createdBy: cris.id,
    });
    as("operator", sector.id, ana.id);

    await preview(foreign.id);

    const dialog = screen.getByRole("dialog", {
      name: "Solicitação não encontrada.",
    });
    expect(
      within(dialog).getByText("Ela não existe ou é de outro setor."),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Fechar" }),
    ).toBeInTheDocument();
    expect(slot("request-sheet-status").childElementCount).toBe(0);
    expect(screen.queryByText("Mudar status")).toBeNull();
  });
});
