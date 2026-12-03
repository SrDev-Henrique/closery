import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { ExportCsvLink } from "./ExportCsvLink";

function setup(href: string) {
  return render(
    <TooltipProvider>
      <ExportCsvLink href={href} />
    </TooltipProvider>,
  );
}

describe("ExportCsvLink", () => {
  it("é um <a download> comum com o href recebido (nunca next/link)", () => {
    setup("/api/dashboard/export?periodo=30");

    const link = screen.getByRole("link", { name: "Exportar CSV" });
    expect(link.tagName).toBe("A");
    expect(link).toHaveAttribute("href", "/api/dashboard/export?periodo=30");
    expect(link).toHaveAttribute("download");
    // O next/link prefetcha a rota; um download nunca deve fazê-lo.
    expect(link).not.toHaveAttribute("data-prefetch");
  });

  it("o nome acessível é um só, o do rótulo, e o ícone é decorativo", () => {
    const { container } = setup("/x");

    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("link")).toHaveAccessibleName("Exportar CSV");
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("o foco no link mostra o tooltip com o mesmo rótulo", async () => {
    setup("/x");

    await userEvent.tab();

    expect(screen.getByRole("link")).toHaveFocus();
    await waitFor(() =>
      expect(
        document.querySelector('[data-slot="tooltip-content"]'),
      ).toHaveTextContent("Exportar CSV"),
    );
  });
});
