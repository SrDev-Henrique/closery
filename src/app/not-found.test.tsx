import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import NotFound from "@/app/not-found";

describe("not-found.tsx", () => {
  it("mostra o título 'Página não encontrada'", () => {
    render(<NotFound />);

    expect(
      screen.getByRole("heading", { name: "Página não encontrada" }),
    ).toBeInTheDocument();
  });

  it("fica fora do shell: o cabeçalho público (banner) e um único main com o título e o link", () => {
    render(<NotFound />);

    const banner = screen.getByRole("banner");
    const main = screen.getByRole("main");
    expect(within(banner).getByText("Closery")).toBeInTheDocument();
    expect(main).not.toContainElement(banner);
    expect(
      within(main).getByRole("heading", {
        level: 1,
        name: "Página não encontrada",
      }),
    ).toBeInTheDocument();
    expect(
      within(main).getByRole("link", { name: "Voltar ao início" }),
    ).toBeInTheDocument();
  });

  it("o link 'Voltar ao início' aponta para / e é um link, não um botão", () => {
    render(<NotFound />);

    expect(
      screen.getByRole("link", { name: "Voltar ao início" }),
    ).toHaveAttribute("href", "/");
    expect(
      screen.queryByRole("button", { name: "Voltar ao início" }),
    ).not.toBeInTheDocument();
  });
});
