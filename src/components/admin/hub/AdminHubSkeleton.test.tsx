import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AdminHubSkeleton } from "./AdminHubSkeleton";

describe("AdminHubSkeleton", () => {
  it("espelha a página: a grade dos cinco cartões, ocupada e com nome próprio", () => {
    render(<AdminHubSkeleton />);

    const grid = screen.getByRole("list", { name: "Carregando cadastros" });
    expect(grid).toHaveAttribute("aria-busy", "true");
    expect(within(grid).getAllByRole("listitem")).toHaveLength(5);
  });

  it("não mostra título nem link: o que é do administrador não aparece antes do portão", () => {
    render(<AdminHubSkeleton />);

    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
