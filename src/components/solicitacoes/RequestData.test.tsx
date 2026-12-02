import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { RequestDetailView } from "@/features/requests/types";
import { RequestData } from "./RequestData";

const ID = "11111111-1111-4111-8111-111111111111"; // avatarTilt(ID) = "-1.9deg"
const USER_ID = "22222222-2222-4222-8222-222222222222";
const HANDOVER_ID = "33333333-3333-4333-8333-333333333333";

function detailOf(
  overrides: Partial<RequestDetailView> = {},
): RequestDetailView {
  return {
    id: ID,
    sectorId: "44444444-4444-4444-8444-444444444444",
    sectorName: "Setor Teste",
    sectorActive: true,
    sectorColor: "peach",
    description: "Rolos para a doca",
    destinationName: "Doca 3",
    destinationIsOther: false,
    status: "requested",
    createdById: USER_ID,
    createdByName: "Ana Teste",
    // 12:00Z = 09:00 em São Paulo.
    createdAt: new Date("2026-11-20T12:00:00Z"),
    statusChangedAt: new Date("2026-11-20T12:00:00Z"),
    daysInStatus: 0,
    stale: false,
    origin: null,
    items: [],
    timeline: [],
    comments: { rows: [], total: 0, hasEarlier: false, limit: 50 },
    capabilities: {
      canView: true,
      canMove: true,
      canCancel: true,
      canComment: true,
    },
    ...overrides,
  };
}

const ORIGIN = {
  handoverId: HANDOVER_ID,
  shiftName: "Turno Manhã",
  operationalDate: "2026-11-20",
};

function avatarFrame(): HTMLElement {
  const frame = document.querySelector('[data-slot="user-avatar"]');
  if (!(frame instanceof HTMLElement)) throw new Error("sem avatar");
  return frame;
}

describe("RequestData — página", () => {
  it("é a região 'Dados' (h2 só para leitor de tela) com um dl", () => {
    render(<RequestData detail={detailOf()} showSector layout="page" />);

    const region = screen.getByRole("region", { name: "Dados" });
    expect(
      within(region).getByRole("heading", { level: 2, name: "Dados" }),
    ).toHaveClass("sr-only");
    expect(region.querySelector("dl")).not.toBeNull();
  });

  it("admin: Setor com a bolinha na cor do setor; os rótulos são Geist Mono 11 maiúsculos", () => {
    const { container } = render(
      <RequestData detail={detailOf()} showSector layout="page" />,
    );

    const term = screen.getByText("Setor");
    expect(term.tagName).toBe("DT");
    expect(term).toHaveClass(
      "font-mono",
      "text-[11px]",
      "font-medium",
      "tracking-[0.06em]",
      "uppercase",
      "text-muted-foreground",
    );
    expect(screen.getByText("Setor Teste")).toBeInTheDocument();
    const dot = container.querySelector("dd > span[aria-hidden]");
    expect(dot).toHaveClass("size-[9px]", "rounded-full", "bg-sector-peach");
  });

  it("operador (showSector=false): nenhuma linha Setor, mesmo com o nome no dado", () => {
    render(
      <RequestData detail={detailOf()} showSector={false} layout="page" />,
    );

    expect(screen.queryByText("Setor")).toBeNull();
    expect(screen.queryByText("Setor Teste")).toBeNull();
    expect(screen.getByText("Destino")).toBeInTheDocument();
  });

  it("cada cor da paleta troca só a classe da bolinha", () => {
    const { container, rerender } = render(
      <RequestData
        detail={detailOf({ sectorColor: "lilac" })}
        showSector
        layout="page"
      />,
    );
    expect(container.querySelector("dd > span[aria-hidden]")).toHaveClass(
      "bg-sector-lilac",
    );

    rerender(
      <RequestData
        detail={detailOf({ sectorColor: "green" })}
        showSector
        layout="page"
      />,
    );
    const dot = container.querySelector("dd > span[aria-hidden]");
    expect(dot).toHaveClass("bg-sector-green");
    expect(dot).not.toHaveClass("bg-sector-lilac");
  });

  it("Destino: o rótulo de 'Outro' leva a marca; o texto longo quebra", () => {
    const long = "Galpão".repeat(14); // 84 caracteres sem espaço
    render(
      <RequestData
        detail={detailOf({
          destinationName: long,
          destinationIsOther: true,
        })}
        showSector={false}
        layout="page"
      />,
    );

    const value = screen.getByText(`${long} (outro destino)`);
    expect(value.tagName).toBe("DD");
    expect(value).toHaveClass("min-w-0", "break-words", "text-[15.5px]");
  });

  it("Criada por: avatar de 40 pela rota, a −3° fixo, nome e data em nós separados", () => {
    render(
      <RequestData detail={detailOf()} showSector={false} layout="page" />,
    );

    const frame = avatarFrame();
    expect(frame).toHaveClass("size-[40px]", "rounded-[14px]");
    expect(frame.style.transform).toBe("rotate(-3deg)");
    expect(frame.querySelector("img")).toHaveAttribute(
      "src",
      `/api/avatar/v1/${USER_ID}`,
    );
    const name = screen.getByText("Ana Teste");
    expect(name).toHaveClass("font-heading", "font-bold", "text-[15.5px]");
    const when = screen.getByText("20/11/2026 às 09:00");
    expect(when).toHaveClass("font-mono", "text-[12.5px]");
    expect(name.parentElement).toBe(when.parentElement);
  });

  it("a data é a de São Paulo (02:59Z ainda é o dia anterior)", () => {
    render(
      <RequestData
        detail={detailOf({ createdAt: new Date("2026-11-21T02:59:00Z") })}
        showSector={false}
        layout="page"
      />,
    );

    expect(screen.getByText("20/11/2026 às 23:59")).toBeInTheDocument();
  });

  it("Origem: bloco com o ícone, link para a passagem e alvo de 44 no celular", () => {
    render(
      <RequestData
        detail={detailOf({ origin: ORIGIN })}
        showSector={false}
        layout="page"
      />,
    );

    const link = screen.getByRole("link", {
      name: "Criada na passagem de Turno Manhã de 20/11/2026",
    });
    expect(link).toHaveAttribute("href", `/passagens/${HANDOVER_ID}`);
    expect(link).toHaveClass(
      "inline-flex",
      "rounded-[18px]",
      "bg-accent",
      "hover:brightness-[1.08]",
      "max-md:min-h-11",
    );
    expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("Origem")).toBeInTheDocument();
  });

  it("sem origem a linha Origem não existe", () => {
    render(<RequestData detail={detailOf()} showSector layout="page" />);

    expect(screen.queryByText("Origem")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
  });
});

describe("RequestData — preview (sheet)", () => {
  it("é um dl em bloco accent de raio 24, grade auto/1fr e sem título", () => {
    const { container } = render(
      <RequestData detail={detailOf()} showSector layout="sheet" />,
    );

    const list = container.querySelector("dl");
    expect(list).toHaveClass(
      "grid",
      "grid-cols-[auto_minmax(0,1fr)]",
      "items-center",
      "gap-x-5",
      "gap-y-3",
      "rounded-[24px]",
      "bg-accent",
      "text-[14.5px]",
    );
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("Criada por: avatar de 30 com a inclinação do id e '{nome} em {data}' num nó só", () => {
    render(
      <RequestData detail={detailOf()} showSector={false} layout="sheet" />,
    );

    const frame = avatarFrame();
    expect(frame).toHaveClass("size-[30px]", "rounded-[10px]");
    expect(frame.style.transform).toBe("rotate(-1.9deg)");
    expect(frame.querySelector("img")).toHaveAttribute(
      "src",
      `/api/avatar/v1/${USER_ID}`,
    );
    expect(
      screen.getByText("Ana Teste em 20/11/2026 às 09:00"),
    ).toBeInTheDocument();
  });

  it("Setor (admin) com a bolinha de 8; o operador não vê a linha", () => {
    const { container, rerender } = render(
      <RequestData detail={detailOf()} showSector layout="sheet" />,
    );
    expect(container.querySelector("dd > span[aria-hidden]")).toHaveClass(
      "size-2",
      "bg-sector-peach",
    );

    rerender(
      <RequestData detail={detailOf()} showSector={false} layout="sheet" />,
    );
    expect(screen.queryByText("Setor")).toBeNull();
  });

  it("Origem é um link sublinhado (sem o bloco da página)", () => {
    render(
      <RequestData
        detail={detailOf({ origin: ORIGIN })}
        showSector
        layout="sheet"
      />,
    );

    const link = screen.getByRole("link", {
      name: "Criada na passagem de Turno Manhã de 20/11/2026",
    });
    expect(link).toHaveAttribute("href", `/passagens/${HANDOVER_ID}`);
    expect(link).toHaveClass("underline", "underline-offset-4");
    expect(link).not.toHaveClass("rounded-[18px]");
    expect(link.querySelector("svg")).toBeNull();
    expect(link).toHaveClass(
      "max-md:inline-flex",
      "max-md:min-h-11",
      "max-md:items-center",
    );
  });
});
