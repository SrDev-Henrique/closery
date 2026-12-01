import { render, screen } from "@testing-library/react";
import Link from "next/link";
import { describe, expect, it } from "vitest";

import { EMPTY_CARD_ACTION_CLASS, EmptyCard } from "./EmptyCard";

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
});
