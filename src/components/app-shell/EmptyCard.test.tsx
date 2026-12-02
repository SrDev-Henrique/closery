import { render, screen } from "@testing-library/react";
import Link from "next/link";
import { describe, expect, it } from "vitest";

import { SECTOR_COLOR_BG, SECTOR_COLORS } from "@/features/sectors/colors";

import {
  EMPTY_CARD_ACTION_CLASS,
  EMPTY_CARD_ACTION_ON_PASTEL_CLASS,
  EmptyCard,
} from "./EmptyCard";

const SRC = "data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C/svg%3E";

describe("EmptyCard", () => {
  it("mostra o título como h2, a descrição e o avatar de 84px inclinado -5 graus", () => {
    const { container } = render(
      <EmptyCard
        title="Nenhuma passagem neste período."
        description="Mude o período ou os filtros para ver mais."
        avatarSrc={SRC}
      />,
    );

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Nenhuma passagem neste período.",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Mude o período ou os filtros para ver mais."),
    ).toBeInTheDocument();
    const avatar = container.querySelector('[data-slot="user-avatar"]');
    expect(avatar).toHaveClass("size-[84px]");
    expect(avatar).toHaveStyle({ transform: "rotate(-5deg)" });
    expect(container.querySelector("img")).toHaveAttribute("src", SRC);
  });

  it("título e descrição ficam a 6px um do outro (gap-1.5, como o protótipo)", () => {
    render(<EmptyCard title="Vazio." description="Detalhe." avatarSrc={SRC} />);
    const text = screen.getByRole("heading", { level: 2 }).parentElement;
    expect(text).toHaveClass("flex", "flex-col", "gap-1.5");
    expect(text).not.toHaveClass("gap-1");
  });

  it("o cartão tem as classes do vazio de hoje (raio 32, card, padding 32 e 22 no celular)", () => {
    const { container } = render(<EmptyCard title="Vazio." avatarSrc={SRC} />);

    const card = container.firstElementChild;
    expect(card).toHaveClass(
      "flex",
      "flex-col",
      "items-start",
      "gap-4",
      "rounded-[32px]",
      "bg-card",
      "p-8",
      "max-md:p-5.5",
    );
    expect(screen.getByRole("heading", { name: "Vazio." })).toHaveClass(
      "font-heading",
      "text-[28px]",
      "leading-[1.1]",
      "font-black",
      "tracking-[-0.02em]",
    );
  });

  it("sem descrição não desenha o parágrafo", () => {
    const { container } = render(<EmptyCard title="Vazio." avatarSrc={SRC} />);
    expect(container.querySelector("p")).toBeNull();
  });

  it("a descrição tem 15px, leading normal e muted-foreground", () => {
    render(<EmptyCard title="Vazio." description="Explica." avatarSrc={SRC} />);
    expect(screen.getByText("Explica.")).toHaveClass(
      "text-[15px]",
      "leading-[normal]",
      "text-muted-foreground",
    );
  });

  it("sem ação não há link nem botão", () => {
    render(<EmptyCard title="Vazio." avatarSrc={SRC} />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("a ação é o nó que o chamador passa, depois do texto", () => {
    render(
      <EmptyCard
        title="Nenhum setor ativo."
        avatarSrc={SRC}
        action={
          <Link href="/admin/setores" className={EMPTY_CARD_ACTION_CLASS}>
            Ir para Setores
          </Link>
        }
      />,
    );

    const link = screen.getByRole("link", { name: "Ir para Setores" });
    expect(link).toHaveAttribute("href", "/admin/setores");
    expect(link).toHaveClass(
      "h-12",
      "rounded-full",
      "bg-primary",
      "px-5",
      "font-heading",
      "text-base",
      "leading-[normal]",
      "font-bold",
      "text-primary-foreground",
      "focus-visible:outline-solid",
    );
    const heading = screen.getByRole("heading", { level: 2 });
    expect(
      heading.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("avatarSize troca o tamanho do avatar (padrão 84)", () => {
    const { container } = render(
      <EmptyCard title="Vazio." avatarSrc={SRC} avatarSize={44} />,
    );
    expect(container.querySelector('[data-slot="user-avatar"]')).toHaveClass(
      "size-[44px]",
    );
  });

  it("título longo quebra dentro do cartão sem cortar o texto", () => {
    const long = "Nenhuma passagem neste período ".repeat(12).trim();
    render(<EmptyCard title={long} avatarSrc={SRC} />);
    expect(screen.getByRole("heading", { name: long })).toBeInTheDocument();
  });

  it("o tom padrão é card: sem cor de setor, com o texto em muted-foreground", () => {
    const { container } = render(
      <EmptyCard title="Vazio." description="Explica." avatarSrc={SRC} />,
    );
    const card = container.firstElementChild;
    expect(card).toHaveAttribute("data-tone", "card");
    for (const name of SECTOR_COLORS.map((color) => SECTOR_COLOR_BG[color])) {
      expect(card, name).not.toHaveClass(name);
    }
    expect(card).not.toHaveClass("text-on-pastel");
    expect(container.querySelector('[data-slot="user-avatar"]')).toHaveClass(
      "bg-frame",
    );
  });
});

describe("EmptyCard tone=sector (o 'sem turnos' na cor do setor)", () => {
  function sectorCard(color: (typeof SECTOR_COLORS)[number]) {
    return render(
      <EmptyCard
        tone="sector"
        color={color}
        title="Nenhum turno neste setor."
        description="Cadastre o horário do primeiro turno."
        avatarSrc={SRC}
      />,
    );
  }

  it.each(
    SECTOR_COLORS,
  )("color=%s pinta o cartão com o token do setor e a tinta fixa", (color) => {
    const { container } = sectorCard(color);
    const card = container.firstElementChild;
    expect(card).toHaveAttribute("data-tone", "sector");
    expect(card).toHaveClass(
      SECTOR_COLOR_BG[color],
      "text-on-pastel",
      "rounded-[32px]",
    );
    expect(card).not.toHaveClass("bg-card");
    for (const other of SECTOR_COLORS.filter((name) => name !== color)) {
      expect(card, other).not.toHaveClass(SECTOR_COLOR_BG[other]);
    }
  });

  it("padding 28/32 (22 no celular), gap 16, título 32/1,05 e descrição em on-pastel-muted", () => {
    const { container } = sectorCard("lilac");
    expect(container.firstElementChild).toHaveClass(
      "gap-4",
      "px-8",
      "py-7",
      "max-md:p-5.5",
    );
    expect(container.firstElementChild).not.toHaveClass("p-8");
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Nenhum turno neste setor.",
      }),
    ).toHaveClass(
      "font-heading",
      "text-[32px]",
      "leading-[1.05]",
      "font-black",
      "tracking-[-0.02em]",
    );
    const description = screen.getByText(
      "Cadastre o horário do primeiro turno.",
    );
    expect(description).toHaveClass("text-on-pastel-muted", "text-[15px]");
    expect(description).not.toHaveClass("text-muted-foreground");
  });

  it("o avatar tem 84px, a moldura na tinta on-pastel e a inclinação de -5 graus", () => {
    const { container } = sectorCard("sky");
    const avatar = container.querySelector('[data-slot="user-avatar"]');
    expect(avatar).toHaveClass("size-[84px]", "bg-on-pastel");
    expect(avatar).not.toHaveClass("bg-frame");
    expect(avatar).toHaveStyle({ transform: "rotate(-5deg)" });
  });

  it("com avatar de 64 o setor mantém o desenho do setor (título 32), não o compacto", () => {
    const { container } = render(
      <EmptyCard
        tone="sector"
        color="peach"
        title="Vazio."
        avatarSrc={SRC}
        avatarSize={64}
      />,
    );
    expect(screen.getByRole("heading", { name: "Vazio." })).toHaveClass(
      "text-[32px]",
    );
    expect(container.firstElementChild).toHaveClass("gap-4", "bg-sector-peach");
  });

  it("a ação do setor usa o botão de tinta fixa, com contorno de 2px no foco e sem o bg-primary", () => {
    render(
      <EmptyCard
        tone="sector"
        color="green"
        title="Nenhum turno neste setor."
        avatarSrc={SRC}
        action={
          <Link
            href="/admin/turnos"
            className={EMPTY_CARD_ACTION_ON_PASTEL_CLASS}
          >
            Ir para Turnos
          </Link>
        }
      />,
    );
    const link = screen.getByRole("link", { name: "Ir para Turnos" });
    expect(link).toHaveAttribute("href", "/admin/turnos");
    expect(link).toHaveClass(
      "h-12",
      "rounded-full",
      "bg-on-pastel",
      "text-on-pastel-ink",
      "px-[22px]",
      "gap-2.5",
      "font-heading",
      "font-bold",
      "focus-visible:outline-2",
      "focus-visible:outline-solid",
      "focus-visible:outline-offset-2",
      "focus-visible:outline-on-pastel",
    );
    expect(link).not.toHaveClass("bg-primary");
    expect(link).not.toHaveClass("text-primary-foreground");
    expect(EMPTY_CARD_ACTION_CLASS).toContain("bg-primary");
  });

  it("o tipo exige color com tone=sector e recusa color no tom card", () => {
    const sectorSemCor = () => (
      // @ts-expect-error `color` é obrigatória com tone="sector"
      <EmptyCard title="Vazio." avatarSrc={SRC} tone="sector" />
    );
    const cardComCor = () => (
      // @ts-expect-error `color` só vale com tone="sector"
      <EmptyCard title="Vazio." avatarSrc={SRC} color="lilac" />
    );
    expect(typeof sectorSemCor).toBe("function");
    expect(typeof cardComCor).toBe("function");
  });
});

describe("EmptyCard avatarSize=64 (o 'sem itens' em cartão)", () => {
  it("avatar de 64, gap 14, padding 28/32, título 26/1,1 e texto de 1,5 com 520px de largura máxima", () => {
    const { container } = render(
      <EmptyCard
        title="Nenhum item neste setor."
        description="Cadastre os itens do setor."
        avatarSrc={SRC}
        avatarSize={64}
      />,
    );
    expect(container.querySelector('[data-slot="user-avatar"]')).toHaveClass(
      "size-[64px]",
    );
    expect(container.firstElementChild).toHaveClass(
      "gap-3.5",
      "px-8",
      "py-7",
      "bg-card",
    );
    expect(
      screen.getByRole("heading", { name: "Nenhum item neste setor." }),
    ).toHaveClass("text-[26px]", "leading-[1.1]", "font-black");
    const description = screen.getByText("Cadastre os itens do setor.");
    expect(description).toHaveClass(
      "max-w-[520px]",
      "leading-[1.5]",
      "text-pretty",
      "text-muted-foreground",
    );
    expect(description.parentElement).toHaveClass("gap-2.5");
  });

  it("os outros tamanhos de avatar não ganham o desenho compacto", () => {
    for (const size of [44, 84] as const) {
      const { container, unmount } = render(
        <EmptyCard title="Vazio." avatarSrc={SRC} avatarSize={size} />,
      );
      expect(container.firstElementChild).toHaveClass("gap-4", "p-8");
      expect(screen.getByRole("heading", { name: "Vazio." })).toHaveClass(
        "text-[28px]",
      );
      unmount();
    }
  });

  it("com a ação do card (bg-primary) o botão continua o primário de 48px", () => {
    render(
      <EmptyCard
        title="Nenhum item neste setor."
        avatarSrc={SRC}
        avatarSize={64}
        action={
          <Link href="/admin/itens" className={EMPTY_CARD_ACTION_CLASS}>
            Ir para Itens
          </Link>
        }
      />,
    );
    expect(screen.getByRole("link", { name: "Ir para Itens" })).toHaveClass(
      "h-12",
      "bg-primary",
    );
  });

  it('copy="relaxed": a coluna de texto tem 560 no máximo e a descrição, leading 1,5 e text-pretty (o vazio de Solicitações)', () => {
    const { container } = render(
      <EmptyCard
        title="Vazio."
        description="Explica."
        avatarSrc={SRC}
        copy="relaxed"
      />,
    );
    const heading = screen.getByRole("heading", { level: 2 });
    expect(heading.parentElement).toHaveClass(
      "flex",
      "flex-col",
      "gap-1.5",
      "max-w-[560px]",
    );
    const description = screen.getByText("Explica.");
    expect(description).toHaveClass(
      "text-[15px]",
      "leading-[1.5]",
      "text-pretty",
      "text-muted-foreground",
    );
    expect(description).not.toHaveClass("leading-[normal]");
    expect(container.firstElementChild).toHaveClass(
      "gap-4",
      "rounded-[32px]",
      "bg-card",
      "p-8",
      "max-md:p-5.5",
    );
    expect(heading).toHaveClass("text-[28px]", "leading-[1.1]");
    expect(container.querySelector('[data-slot="user-avatar"]')).toHaveClass(
      "size-[84px]",
    );
  });

  it('sem copy, ou com copy="default", o cartão de hoje não muda (sem 560, descrição em leading normal)', () => {
    for (const props of [{}, { copy: "default" as const }]) {
      const { unmount } = render(
        <EmptyCard
          title="Vazio."
          description="Explica."
          avatarSrc={SRC}
          {...props}
        />,
      );
      const heading = screen.getByRole("heading", { level: 2 });
      expect(heading.parentElement).not.toHaveClass("max-w-[560px]");
      expect(screen.getByText("Explica.")).toHaveClass("leading-[normal]");
      expect(screen.getByText("Explica.")).not.toHaveClass("text-pretty");
      unmount();
    }
  });

  it('copy="relaxed" é ignorado no tom sector e no avatar de 64 (cada um tem a sua medida)', () => {
    const { rerender } = render(
      <EmptyCard
        title="Vazio."
        description="Explica."
        avatarSrc={SRC}
        tone="sector"
        color="lilac"
        copy="relaxed"
      />,
    );
    expect(screen.getByRole("heading", { level: 2 })).toHaveClass(
      "text-[32px]",
      "leading-[1.05]",
    );
    expect(
      screen.getByRole("heading", { level: 2 }).parentElement,
    ).not.toHaveClass("max-w-[560px]");
    rerender(
      <EmptyCard
        title="Vazio."
        description="Explica."
        avatarSrc={SRC}
        avatarSize={64}
        copy="relaxed"
      />,
    );
    expect(screen.getByRole("heading", { level: 2 })).toHaveClass(
      "text-[26px]",
    );
    expect(screen.getByText("Explica.")).toHaveClass(
      "max-w-[520px]",
      "leading-[1.5]",
    );
  });
});
