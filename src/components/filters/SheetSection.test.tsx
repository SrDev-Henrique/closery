import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SheetSection } from "./SheetSection";

describe("SheetSection", () => {
  it("desenha a seção com o título e o conteúdo, na ordem", () => {
    const { container } = render(
      <SheetSection title="Status">
        <button type="button">Abertas</button>
      </SheetSection>,
    );
    const section = container.querySelector("section");
    expect(section).not.toBeNull();
    expect(section).toHaveClass("flex", "flex-col", "gap-2.5");
    const title = screen.getByText("Status");
    expect(title.tagName).toBe("SPAN");
    expect(title).toHaveClass(
      "font-mono",
      "text-[12px]",
      "uppercase",
      "text-muted-foreground",
    );
    expect(section?.firstElementChild).toBe(title);
    expect(screen.getByRole("button", { name: "Abertas" })).toBeInTheDocument();
  });

  it("título longo e conteúdo vazio não quebram", () => {
    const long = "Entregue em um intervalo muito longo de dias";
    const { container } = render(
      <SheetSection title={long}>{null}</SheetSection>,
    );
    expect(screen.getByText(long)).toBeInTheDocument();
    expect(container.querySelector("section")?.children).toHaveLength(1);
  });
});
