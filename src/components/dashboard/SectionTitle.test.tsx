import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SectionTitle } from "./SectionTitle";

describe("SectionTitle", () => {
  it("é um título de nível 2 que nomeia o bloco pelo id", () => {
    render(<SectionTitle id="bloco" title="Passagens" />);
    const heading = screen.getByRole("heading", {
      level: 2,
      name: "Passagens",
    });
    expect(heading).toHaveAttribute("id", "bloco");
  });

  it("mostra a descrição só quando ela existe", () => {
    const { rerender } = render(<SectionTitle title="Estoque" />);
    expect(document.querySelector("p")).toBeNull();
    rerender(<SectionTitle title="Estoque" description="Última contagem." />);
    expect(screen.getByText("Última contagem.")).toBeInTheDocument();
  });
});
