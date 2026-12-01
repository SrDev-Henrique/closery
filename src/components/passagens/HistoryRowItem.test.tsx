import { cleanup, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { HistoryRow } from "@/features/handovers/history";
import { avatarTilt } from "@/features/handovers/historyPresentation";
import { spDate } from "../../../test/clock";
import { HistoryRowItem } from "./HistoryRowItem";

const SECTOR = "22222222-2222-4222-8222-222222222222";
const SHIFT = "33333333-3333-4333-8333-333333333333";
const HANDOVER = "44444444-4444-4444-8444-444444444444";

function row(overrides: Partial<HistoryRow> = {}): HistoryRow {
  return {
    key: `${SECTOR}:${SHIFT}:2026-11-20`,
    operationalDate: "2026-11-20",
    shiftId: SHIFT,
    shiftName: "Turno Manhã",
    sectorId: SECTOR,
    sectorName: "Setor Teste",
    sectorColor: "lilac",
    shiftStartsAt: "06:00",
    shiftEndsAt: "14:00",
    handoverId: HANDOVER,
    deliveredById: "11111111-1111-4111-8111-111111111111",
    situation: "confirmed",
    corrected: false,
    hasDraft: false,
    deliveredByName: "Ana Teste",
    deliveredAt: spDate("2026-11-20", "14:05"),
    draftSavedAt: null,
    draftSavedByName: null,
    draftSavedById: null,
    confirmedByName: "Bia Teste",
    confirmedAt: spDate("2026-11-20", "14:20"),
    ...overrides,
  };
}

function renderRow(
  props: Omit<Parameters<typeof HistoryRowItem>[0], "minDate">,
) {
  render(
    <ul>
      <HistoryRowItem minDate="2026-10-21" {...props} />
    </ul>,
  );
}

describe("HistoryRowItem", () => {
  it("os textos da linha usam a altura de linha natural do protótipo (leading normal)", () => {
    renderRow({ row: row(), showSector: false, sectorParam: null });

    expect(screen.getByText("06:00–14:00")).toHaveClass("leading-[normal]");
    expect(screen.getByText(/Entregue por Ana Teste/)).toHaveClass(
      "leading-[normal]",
    );
  });

  it("confirmada: dia, turno, quem entregou, selo com o nome e link Abrir", () => {
    renderRow({ row: row(), showSector: false, sectorParam: null });

    const item = screen.getByRole("listitem");
    expect(item).toHaveTextContent("Turno Manhã");
    expect(item).toHaveTextContent("06:00–14:00");
    expect(item).toHaveTextContent("Entregue por Ana Teste às 14:05");
    expect(item).toHaveTextContent("Confirmada por Bia Teste");
    expect(item).not.toHaveTextContent("Corrigida");
    expect(item).not.toHaveTextContent("Setor Teste");
    expect(
      screen.getByRole("link", {
        name: "Abrir passagem de Turno Manhã em 20/11/2026",
      }),
    ).toHaveAttribute("href", `/passagens/${HANDOVER}`);
  });

  it("o avatar aponta para a rota com a semente de quem entregou (nunca data URI)", () => {
    renderRow({ row: row(), showSector: false, sectorParam: null });
    const img = screen.getByRole("listitem").querySelector("img");
    expect(img).not.toBeNull();
    expect(img).toHaveAttribute(
      "src",
      "/api/avatar/v1/11111111-1111-4111-8111-111111111111",
    );
    expect(img).toHaveAttribute("alt", "");
    expect(screen.getByRole("listitem").innerHTML).not.toContain("data:image");
  });

  it("rascunho usa a semente de quem salvou; sem ninguém, o tile tracejado e nenhuma imagem", () => {
    renderRow({
      row: row({
        handoverId: null,
        deliveredById: null,
        deliveredByName: null,
        deliveredAt: null,
        situation: "missing",
        hasDraft: true,
        draftSavedById: "22222222-2222-4222-8222-222222222222",
        draftSavedByName: "Carla Teste",
        draftSavedAt: spDate("2026-11-20", "13:00"),
      }),
      showSector: false,
      sectorParam: null,
    });
    expect(screen.getByRole("listitem").querySelector("img")).toHaveAttribute(
      "src",
      "/api/avatar/v1/22222222-2222-4222-8222-222222222222",
    );
    cleanup();
    renderRow({
      row: row({
        handoverId: null,
        deliveredById: null,
        deliveredByName: null,
        deliveredAt: null,
        situation: "missing",
      }),
      showSector: false,
      sectorParam: null,
    });
    expect(screen.getByRole("listitem").querySelector("img")).toBeNull();
  });

  it("corrigida: o selo 'Corrigida' aparece ao lado da situação", () => {
    renderRow({
      row: row({ corrected: true }),
      showSector: false,
      sectorParam: null,
    });

    const item = screen.getByRole("listitem");
    expect(item).toHaveTextContent("Confirmada por Bia Teste");
    expect(item).toHaveTextContent("Corrigida");
  });

  it("aguardando e não confirmada mostram o texto da situação (nunca só cor)", () => {
    renderRow({
      row: row({
        situation: "awaiting",
        confirmedByName: null,
        confirmedAt: null,
      }),
      showSector: false,
      sectorParam: null,
    });
    expect(screen.getByText("Aguardando recebimento")).toBeInTheDocument();
  });

  it("não confirmada", () => {
    renderRow({
      row: row({
        situation: "unconfirmed",
        confirmedByName: null,
        confirmedAt: null,
      }),
      showSector: false,
      sectorParam: null,
    });
    expect(screen.getByText("Não confirmada")).toBeInTheDocument();
  });

  it("admin em 'Todos os setores' vê o setor na linha", () => {
    renderRow({ row: row(), showSector: true, sectorParam: "todos" });
    expect(screen.getByRole("listitem")).toHaveTextContent("Setor Teste");
    expect(screen.getByRole("listitem")).toHaveTextContent(
      "Entregue por Ana Teste às 14:05",
    );
  });

  it("sem passagem: sem 'Entregue por' e com o link 'Entregar turno' para aquele turno e dia", () => {
    renderRow({
      row: row({
        handoverId: null,
        situation: "missing",
        deliveredByName: null,
        deliveredAt: null,
        confirmedByName: null,
        confirmedAt: null,
      }),
      showSector: false,
      sectorParam: null,
    });

    const item = screen.getByRole("listitem");
    expect(item).toHaveTextContent("Sem passagem");
    expect(item).not.toHaveTextContent("Entregue por");
    expect(
      screen.getByRole("link", {
        name: "Entregar turno de Turno Manhã em 20/11/2026",
      }),
    ).toHaveAttribute("href", `/passagens/nova?turno=${SHIFT}&data=2026-11-20`);
    expect(
      screen.queryByRole("link", { name: /Abrir/ }),
    ).not.toBeInTheDocument();
  });

  it("sem passagem para o admin: o link leva o setor da linha, não 'todos'", () => {
    renderRow({
      row: row({ handoverId: null, situation: "missing", deliveredAt: null }),
      showSector: true,
      sectorParam: "todos",
    });
    expect(
      screen.getByRole("link", { name: /Entregar turno/ }),
    ).toHaveAttribute(
      "href",
      `/passagens/nova?turno=${SHIFT}&data=2026-11-20&setor=${SECTOR}`,
    );
  });

  it("sem passagem com rascunho: o link é 'Continuar passagem'", () => {
    renderRow({
      row: row({
        handoverId: null,
        situation: "missing",
        hasDraft: true,
        deliveredByName: null,
        deliveredAt: null,
      }),
      showSector: false,
      sectorParam: null,
    });

    expect(
      screen.getByRole("link", {
        name: "Continuar passagem de Turno Manhã em 20/11/2026",
      }),
    ).toHaveAttribute("href", `/passagens/nova?turno=${SHIFT}&data=2026-11-20`);
    expect(
      screen.queryByRole("link", { name: /Entregar turno/ }),
    ).not.toBeInTheDocument();
  });

  describe("fora da janela de 31 dias", () => {
    const missing = {
      handoverId: null,
      situation: "missing" as const,
      deliveredAt: null,
      deliveredByName: null,
      confirmedByName: null,
      confirmedAt: null,
    };

    it("no limite (data == minDate): ainda oferece 'Entregar turno'", () => {
      renderRow({
        row: row({ ...missing, operationalDate: "2026-10-21" }),
        showSector: false,
        sectorParam: null,
      });
      expect(
        screen.getByRole("link", { name: /Entregar turno/ }),
      ).toBeInTheDocument();
    });

    it("um dia antes do limite: sem ação, e a linha continua a aparecer", () => {
      renderRow({
        row: row({ ...missing, operationalDate: "2026-10-20" }),
        showSector: false,
        sectorParam: null,
      });
      expect(screen.getByRole("listitem")).toHaveTextContent("Sem passagem");
      expect(screen.queryByRole("link")).not.toBeInTheDocument();
    });

    it("rascunho antigo: 'Continuar passagem' também some", () => {
      renderRow({
        row: row({ ...missing, hasDraft: true, operationalDate: "2026-10-20" }),
        showSector: false,
        sectorParam: null,
      });
      expect(screen.queryByRole("link")).not.toBeInTheDocument();
    });

    it("passagem existente antiga continua com 'Abrir'", () => {
      renderRow({
        row: row({ operationalDate: "2026-10-20" }),
        showSector: false,
        sectorParam: null,
      });
      expect(screen.getByRole("link", { name: /Abrir/ })).toBeInTheDocument();
    });
  });

  it("rascunho mostra quem salvou e quando, com o avatar de quem salvou", () => {
    renderRow({
      row: row({
        handoverId: null,
        situation: "missing",
        hasDraft: true,
        deliveredByName: null,
        deliveredAt: null,
        deliveredById: null,
        draftSavedByName: "Carla Teste",
        draftSavedById: "11111111-1111-4111-8111-111111111111",
        draftSavedAt: spDate("2026-11-20", "07:58"),
      }),
      showSector: false,
      sectorParam: null,
    });
    expect(screen.getByRole("listitem")).toHaveTextContent(
      "Rascunho salvo às 07:58 por Carla Teste",
    );
    expect(document.querySelectorAll("img")).toHaveLength(1);
  });

  it("sem passagem e sem rascunho usa o tile tracejado, sem avatar", () => {
    renderRow({
      row: row({
        handoverId: null,
        situation: "missing",
        deliveredByName: null,
        deliveredAt: null,
        deliveredById: null,
      }),
      showSector: false,
      sectorParam: null,
    });
    expect(screen.getByRole("listitem")).toHaveTextContent(
      "Ninguém entregou este turno",
    );
    expect(
      document.querySelector('[aria-hidden="true"].border-dashed'),
    ).toBeTruthy();
  });

  describe("detalhes da linha (spec §6.5)", () => {
    const missing = {
      handoverId: null,
      situation: "missing" as const,
      deliveredByName: null,
      deliveredAt: null,
      deliveredById: null,
      confirmedByName: null,
      confirmedAt: null,
    };

    it("o tile tracejado inclina com o mesmo ângulo do avatar da linha", () => {
      const key = row().key;
      const angle = Number.parseFloat(avatarTilt(key));
      expect(angle).not.toBe(0);

      renderRow({ row: row(), showSector: false, sectorParam: null });
      const frame = document.querySelector<HTMLElement>(
        '[data-slot="user-avatar"]',
      );
      expect(frame?.style.transform).toBe(`rotate(${angle}deg)`);

      document.body.innerHTML = "";
      renderRow({
        row: row({ ...missing }),
        showSector: false,
        sectorParam: null,
      });
      const tile = document.querySelector<HTMLElement>(
        '[aria-hidden="true"].border-dashed',
      );
      expect(tile).toBeTruthy();
      expect(tile?.style.transform).toBe(`rotate(${angle}deg)`);
      expect(tile?.style.width).toBe("44px");
      expect(tile?.style.height).toBe("44px");
    });

    it("o avatar vem da rota, não de data URI", () => {
      renderRow({ row: row(), showSector: false, sectorParam: null });
      expect(document.querySelector("img")?.getAttribute("src")).toBe(
        "/api/avatar/v1/11111111-1111-4111-8111-111111111111",
      );
    });

    it("linha 1 com gap 8, as duas linhas do bloco com 3px e horário em 500", () => {
      renderRow({ row: row(), showSector: true, sectorParam: "todos" });
      const name = screen.getByText("Turno Manhã");
      const line1 = name.parentElement;
      expect(line1).toHaveClass("gap-x-2");
      expect(line1).not.toHaveClass("gap-x-3");
      expect(line1?.parentElement).toHaveClass("flex", "flex-col", "gap-[3px]");
      expect(screen.getByText("06:00–14:00")).toHaveClass("font-medium");
    });

    it("nome de turno longo quebra (min-w-0 break-words) e o texto continua inteiro", () => {
      const long = "T".repeat(80);
      renderRow({
        row: row({ shiftName: long }),
        showSector: false,
        sectorParam: null,
      });
      const name = screen.getByText(long);
      expect(name).toHaveClass("min-w-0", "break-words");
    });

    it("'Abrir': gap 6, padding 0 14 0 16, brilho 1,12 só nele, ícone de 15px", () => {
      renderRow({ row: row(), showSector: false, sectorParam: null });
      const link = screen.getByRole("link", { name: /Abrir/ });
      expect(link).toHaveClass(
        "h-10",
        "max-md:h-11",
        "gap-1.5",
        "pl-4",
        "pr-3.5",
        "bg-accent",
        "hover:brightness-[1.12]",
        "transition-[filter]",
        "motion-reduce:transition-none",
      );
      expect(link).not.toHaveClass("hover:brightness-110");
      expect(link.querySelector("svg")).toHaveClass("size-[15px]");
      expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    });

    it.each([
      ["Entregar turno", false],
      ["Continuar passagem", true],
    ])("'%s': gap 8, sem filtro de brilho, ícone de 15px", (label, hasDraft) => {
      renderRow({
        row: row({ ...missing, hasDraft }),
        showSector: false,
        sectorParam: null,
      });
      const link = screen.getByRole("link", { name: new RegExp(label) });
      expect(link).toHaveClass("gap-2", "bg-primary", "h-10", "max-md:h-11");
      expect(link.className).not.toMatch(/brightness/);
      expect(link.className).not.toMatch(/transition-\[filter\]/);
      expect(link.querySelector("svg")).toHaveClass("size-[15px]");
    });

    it("em 'Todos os setores' o chip do setor aparece depois do horário", () => {
      renderRow({ row: row(), showSector: true, sectorParam: "todos" });
      const line1 = screen.getByText("Turno Manhã").parentElement;
      const texts = Array.from(line1?.children ?? []).map((child) =>
        child.textContent?.trim(),
      );
      expect(texts).toEqual(["Turno Manhã", "06:00–14:00", "Setor Teste"]);
    });
  });

  it("os selos usam 26px (size lg)", () => {
    renderRow({ row: row(), showSector: false, sectorParam: null });
    const badges = screen.getByText("Confirmada por Bia Teste").closest("span");
    expect(badges).toHaveClass("h-[26px]");
    expect(badges).not.toHaveClass("h-7");
  });
});
