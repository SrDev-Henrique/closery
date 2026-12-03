import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  CadastroHeroSkeleton,
  CadastroListSkeleton,
  SectorTabsSkeleton,
} from "./CadastroSkeleton";

describe("CadastroListSkeleton", () => {
  it("mostra 4 linhas por padrão e avisa que está ocupado", () => {
    render(<CadastroListSkeleton />);

    const list = screen.getByRole("list", { name: "Carregando" });
    expect(list).toHaveAttribute("aria-busy", "true");
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
  });

  it("respeita a quantidade pedida e aceita zero linhas", () => {
    const { unmount } = render(<CadastroListSkeleton rows={2} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    unmount();

    render(<CadastroListSkeleton rows={0} />);
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });
});

describe("CadastroHeroSkeleton", () => {
  it("não mostra título nem controle: só o esqueleto", () => {
    render(<CadastroHeroSkeleton />);

    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});

describe("SectorTabsSkeleton", () => {
  it("não mostra link nem botão: só o esqueleto, escondido dos leitores de tela", () => {
    const { container } = render(<SectorTabsSkeleton />);

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });
});
