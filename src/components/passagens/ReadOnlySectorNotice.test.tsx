import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ReadOnlySectorNotice } from "./ReadOnlySectorNotice";

describe("ReadOnlySectorNotice", () => {
  it("avisa que o setor está inativo e o que fazer, com ícone e texto", () => {
    const { container } = render(<ReadOnlySectorNotice />);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Setor inativo: só leitura.");
    expect(alert).toHaveTextContent("Peça a um administrador para reativá-lo.");
    // O ícone é decorativo: o texto já diz tudo.
    const icon = container.querySelector("svg");
    expect(icon).not.toBeNull();
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });

  it("usa só tokens de cor, sem cor crua", () => {
    const { container } = render(<ReadOnlySectorNotice />);

    expect(container.innerHTML).not.toMatch(
      /\b(?:text|bg|border)-(?:red|green|blue|yellow|orange|amber|slate|gray)-\d/,
    );
    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it("é um cartão de raio 24, com contorno de 1px, e o cadeado fica num tile de 36", () => {
    const { container } = render(<ReadOnlySectorNotice />);

    expect(screen.getByRole("alert")).toHaveClass(
      "rounded-[24px]",
      "bg-card",
      "shadow-[inset_0_0_0_1px_var(--border)]",
    );
    const tile = container.querySelector("svg")?.parentElement;
    expect(tile).toHaveClass("size-9", "rounded-[12px]", "bg-accent");
  });

  it("o título é Satoshi 700 16 e a descrição, 14px em muted-foreground", () => {
    render(<ReadOnlySectorNotice />);

    expect(screen.getByText("Setor inativo: só leitura.")).toHaveClass(
      "font-heading",
      "text-base",
      "font-bold",
    );
    expect(
      screen.getByText("Peça a um administrador para reativá-lo."),
    ).toHaveClass("text-sm", "text-muted-foreground");
  });

  it("só informa: não oferece botão nem link", () => {
    render(<ReadOnlySectorNotice />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
