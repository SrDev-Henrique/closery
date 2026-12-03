import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TeamSkeleton } from "./TeamSkeleton";

describe("TeamSkeleton", () => {
  it("espelha a página: a lista de convites e a de pessoas, as duas ocupadas e com nome próprio", () => {
    render(<TeamSkeleton />);

    const invites = screen.getByRole("list", { name: "Carregando convites" });
    const people = screen.getByRole("list", { name: "Carregando pessoas" });
    expect(invites).toHaveAttribute("aria-busy", "true");
    expect(people).toHaveAttribute("aria-busy", "true");
  });

  it("não mostra título nem botão: o que é do operador não aparece antes do portão", () => {
    render(<TeamSkeleton />);

    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
